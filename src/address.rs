use crate::{lumen_route_name, LUMEN_NOT_FOUND_URL, DEFAULT_SEARCH_PROVIDER};

pub fn normalize_address(input: &str, search_provider: &str) -> Result<String, String> {
    let input = input.trim();
    if input.is_empty() {
        return Err("Enter a web address or search terms".into());
    }
    // Every lumen:// entry is owned by the browser. Known routes normalize to
    // their canonical URL; unknown routes resolve to the safe internal
    // not-found page and never fall through to a search query.
    if input.to_ascii_lowercase().starts_with("lumen://") {
        return Ok(match lumen_route_name(input) {
            Some(page) => format!("lumen://{page}"),
            None => LUMEN_NOT_FOUND_URL.to_string(),
        });
    }

    // URL schemes are case-insensitive. Normalize only the scheme so the
    // remainder of the URL (including path and query casing) is preserved.
    if let Some((scheme, remainder)) = input.split_once("://") {
        let normalized_scheme = scheme.to_ascii_lowercase();
        if matches!(normalized_scheme.as_str(), "https" | "http" | "file") {
            return Ok(format!("{normalized_scheme}://{remainder}"));
        }
        return Err("That address scheme is not supported".into());
    }

    // These executable/content schemes must remain blocked regardless of case.
    if let Some((scheme, _)) = input.split_once(':') {
        if matches!(scheme.to_ascii_lowercase().as_str(), "javascript" | "data") {
            return Err("That address scheme is not supported".into());
        }
    }

    let looks_like_domain = !input.chars().any(char::is_whitespace)
        && (input == "localhost"
            || input.starts_with("localhost:")
            || input.parse::<std::net::IpAddr>().is_ok()
            || input.contains('.'));
    if looks_like_domain {
        return Ok(format!("https://{input}"));
    }
    let provider = if search_provider.contains("{query}") {
        search_provider
    } else {
        DEFAULT_SEARCH_PROVIDER
    };
    Ok(provider.replace("{query}", &urlencoding(input)))
}

fn urlencoding(input: &str) -> String {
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

#[cfg(test)]
mod tests {
    use super::normalize_address;

    const SEARCH: &str = "https://search/?q={query}";

    #[test]
    fn accepted_url_schemes_are_case_insensitive_and_normalized() {
        for (input, expected) in [
            ("HTTPS://example.com/Path", "https://example.com/Path"),
            ("HTTP://localhost:8000", "http://localhost:8000"),
            ("HtTpS://example.com/MixedCase", "https://example.com/MixedCase"),
            ("FiLe:///tmp/example.txt", "file:///tmp/example.txt"),
            ("https://example.com", "https://example.com"),
        ] {
            assert_eq!(normalize_address(input, SEARCH).unwrap(), expected);
        }
    }

    #[test]
    fn unsafe_schemes_are_rejected_without_case_sensitivity() {
        for input in [
            "javascript:alert(1)",
            "JAVASCRIPT:alert(1)",
            "JaVaScRiPt:alert(1)",
            "data:text/html,hello",
            "DATA:text/html,hello",
            "DaTa:text/html,hello",
            "custom://example.com",
        ] {
            assert!(
                normalize_address(input, SEARCH).is_err(),
                "expected {input:?} to be rejected"
            );
        }
    }
    #[test]
    fn lumen_routes_normalize_to_canonical_and_unknown_to_not_found() {
        for (input, expected) in [
            ("lumen://home", "lumen://home"),
            ("lumen://home/", "lumen://home"),
            ("lumen://settings", "lumen://settings"),
            ("lumen://settings/", "lumen://settings"),
            ("lumen://privacy", "lumen://privacy"),
            ("lumen://downloads", "lumen://downloads"),
            ("lumen://history", "lumen://history"),
            ("lumen://bookmarks", "lumen://bookmarks"),
            ("lumen://about", "lumen://about"),
            ("lumen://HOME", "lumen://home"),
            ("lumen://SETTINGS", "lumen://settings"),
            ("lumen://Privacy", "lumen://privacy"),
            ("lumen://not-found", "lumen://not-found"),
            ("lumen://unknown", "lumen://not-found"),
            ("lumen://", "lumen://not-found"),
            ("LUMEN://HOME", "lumen://home"),
        ] {
            assert_eq!(normalize_address(input, SEARCH).unwrap(), expected, "{input:?}");
        }
    }
}
