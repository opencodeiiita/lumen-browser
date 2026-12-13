use crate::{DEFAULT_SEARCH_PROVIDER, HOME_PAGE_URL, SETTINGS_PAGE_URL};

fn has_valid_http_template(url: &str) -> bool {
    if url.chars().any(|ch| ch.is_whitespace() || ch.is_control()) {
        return false;
    }
    let lower = url.to_ascii_lowercase();
    let rest = if let Some(rest) = lower.strip_prefix("https://") {
        rest
    } else if let Some(rest) = lower.strip_prefix("http://") {
        rest
    } else {
        return false;
    };
    let authority = rest.split(['/', '?', '#']).next().unwrap_or("");
    !authority.is_empty() && authority != "{query}"
}

pub fn effective_search_provider(search_provider: &str) -> &str {
    let trimmed = search_provider.trim();
    if trimmed.contains("{query}") && has_valid_http_template(trimmed) {
        trimmed
    } else {
        DEFAULT_SEARCH_PROVIDER
    }
}

pub fn encode_search_query(input: &str) -> String {
    input
        .bytes()
        .map(|byte| match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (byte as char).to_string()
            }
            b' ' => "+".into(),
            other => format!("%{other:02X}"),
        })
        .collect()
}

pub fn build_search_url(query: &str, search_provider: &str) -> String {
    let provider = effective_search_provider(search_provider);
    provider.replace("{query}", &encode_search_query(query))
}

pub fn normalize_address(input: &str, search_provider: &str) -> Result<String, String> {
    let input = input.trim();
    if input.is_empty() {
        return Err("Enter a web address or search terms".into());
    }
    if input == HOME_PAGE_URL || input == "lumen://home/" {
        return Ok(HOME_PAGE_URL.to_string());
    }
    if input == SETTINGS_PAGE_URL || input == "lumen://settings/" {
        return Ok(SETTINGS_PAGE_URL.to_string());
    }
    for scheme in ["https://", "http://", "file://"] {
        if input
            .get(..scheme.len())
            .is_some_and(|prefix| prefix.eq_ignore_ascii_case(scheme))
        {
            return Ok(format!("{scheme}{}", &input[scheme.len()..]));
        }
    }
    if input.contains("://") || input.starts_with("javascript:") || input.starts_with("data:") {
        return Err("That address scheme is not supported".into());
    }
    let looks_like_domain = !input.chars().any(char::is_whitespace)
        && (input == "localhost"
            || input.starts_with("localhost:")
            || input.parse::<std::net::IpAddr>().is_ok()
            || input.contains('.'));
    if looks_like_domain {
        return Ok(format!("https://{input}"));
    }
    Ok(build_search_url(input, search_provider))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shared_search_provider_validation_accepts_http_and_https_and_rejects_unsafe() {
        for valid in [
            "https://kagi.com/search?q={query}",
            "  https://kagi.com/search?q={query}  ",
            "http://custom-search.example/search?q={query}",
            "http://localhost:8080/search?q={query}",
        ] {
            let trimmed = valid.trim();
            assert_eq!(effective_search_provider(valid), trimmed);
            assert_eq!(
                normalize_address("rust ownership", valid).unwrap(),
                trimmed.replace("{query}", "rust+ownership")
            );
        }

        for rejected in [
            "https://example.com/search?q=",
            "javascript:alert('{query}')",
            "data:text/html,{query}",
            "file:///search?q={query}",
            "https:///search?q={query}",
            "",
        ] {
            assert_eq!(effective_search_provider(rejected), DEFAULT_SEARCH_PROVIDER);
            assert_eq!(
                normalize_address("rust ownership", rejected).unwrap(),
                "https://duckduckgo.com/?q=rust+ownership"
            );
        }
    }

    #[test]
    fn search_query_encoding_is_rfc3986_with_plus_spaces() {
        assert_eq!(
            encode_search_query("C++ (20)! 'test' a*b & c=1"),
            "C%2B%2B+%2820%29%21+%27test%27+a%2Ab+%26+c%3D1"
        );
    }
}
