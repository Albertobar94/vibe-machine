use serde::{Deserialize, Serialize};

/// Smart Play settings (matches frontend SmartPlaySettings interface)
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SmartPlaySettings {
    pub enabled: bool,
    pub duration: f64,           // seconds per clip
    pub timestamps: Vec<u32>,    // array of timestamps in seconds
}

impl Default for SmartPlaySettings {
    fn default() -> Self {
        Self {
            enabled: false,
            duration: 10.0,
            timestamps: vec![0, 30, 60, 90],
        }
    }
}

/// Calculate Smart Play timestamps for a track
///
/// Takes the user-configured timestamps and validates them against
/// the track duration. Returns only valid timestamps that fall within
/// the track's playable range.
///
/// # Arguments
/// * `settings` - Smart Play configuration from user profile
/// * `track_duration` - Track duration in seconds
///
/// # Returns
/// Vector of valid timestamps in seconds
pub fn calculate_timestamps(settings: &SmartPlaySettings, track_duration: f64) -> Vec<u32> {
    if !settings.enabled || track_duration <= 0.0 {
        return vec![];
    }

    // Filter timestamps to only include those within track duration
    settings
        .timestamps
        .iter()
        .filter(|&&ts| (ts as f64) < track_duration)
        .copied()
        .collect()
}

/// Validate a single timestamp against track duration
///
/// # Arguments
/// * `timestamp` - Timestamp in seconds
/// * `track_duration` - Track duration in seconds
///
/// # Returns
/// true if timestamp is valid (within playable range)
#[allow(dead_code)]
pub fn is_timestamp_valid(timestamp: u32, track_duration: f64) -> bool {
    timestamp > 0 && (timestamp as f64) < track_duration
}

/// Get the next valid timestamp after current position
///
/// # Arguments
/// * `current_index` - Current timestamp index (0-based)
/// * `timestamps` - Array of valid timestamps
///
/// # Returns
/// Next timestamp index or None if at the end
#[allow(dead_code)]
pub fn get_next_timestamp_index(current_index: usize, timestamps: &[u32]) -> Option<usize> {
    let next_index = current_index + 1;
    if next_index < timestamps.len() {
        Some(next_index)
    } else {
        None
    }
}

/// Get the previous valid timestamp before current position
///
/// # Arguments
/// * `current_index` - Current timestamp index (0-based)
///
/// # Returns
/// Previous timestamp index or None if at the start
#[allow(dead_code)]
pub fn get_prev_timestamp_index(current_index: usize) -> Option<usize> {
    if current_index > 0 {
        Some(current_index - 1)
    } else {
        None
    }
}

/// Calculate elapsed time for current Smart Play section
///
/// # Arguments
/// * `start_time` - Timestamp when section started (milliseconds, from performance.now())
/// * `current_time` - Current timestamp (milliseconds)
///
/// # Returns
/// Elapsed time in seconds
#[allow(dead_code)]
pub fn calculate_elapsed_seconds(start_time: f64, current_time: f64) -> f64 {
    (current_time - start_time) / 1000.0
}

/// Check if Smart Play section duration has expired
///
/// # Arguments
/// * `elapsed_seconds` - Time elapsed since section started
/// * `duration` - Configured duration per section
///
/// # Returns
/// true if section has expired and should advance to next
#[allow(dead_code)]
pub fn should_advance_to_next(elapsed_seconds: f64, duration: f64) -> bool {
    elapsed_seconds >= duration
}

/// Tauri command to calculate timestamps for a track
#[tauri::command]
pub fn get_smart_play_timestamps(
    settings: SmartPlaySettings,
    track_duration: f64,
) -> Result<Vec<u32>, String> {
    Ok(calculate_timestamps(&settings, track_duration))
}

/// Tauri command to validate Smart Play settings
#[tauri::command]
pub fn validate_smart_play_settings(settings: SmartPlaySettings) -> Result<bool, String> {
    // Check if settings are valid
    if settings.enabled && settings.timestamps.is_empty() {
        return Ok(false);
    }

    if settings.duration <= 0.0 {
        return Ok(false);
    }

    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn create_test_settings(enabled: bool, duration: f64, timestamps: Vec<u32>) -> SmartPlaySettings {
        SmartPlaySettings {
            enabled,
            duration,
            timestamps,
        }
    }

    #[test]
    fn test_calculate_timestamps_all_valid() {
        let settings = create_test_settings(true, 10.0, vec![0, 30, 60, 90]);
        let track_duration = 180.0;

        let result = calculate_timestamps(&settings, track_duration);

        assert_eq!(result, vec![0, 30, 60, 90]);
    }

    #[test]
    fn test_calculate_timestamps_filter_beyond_duration() {
        let settings = create_test_settings(true, 10.0, vec![0, 30, 60, 90, 120, 200]);
        let track_duration = 100.0; // 200 and 120 are beyond this

        let result = calculate_timestamps(&settings, track_duration);

        assert_eq!(result, vec![0, 30, 60, 90]);
    }

    #[test]
    fn test_calculate_timestamps_disabled() {
        let settings = create_test_settings(false, 10.0, vec![0, 30, 60, 90]);
        let track_duration = 180.0;

        let result = calculate_timestamps(&settings, track_duration);

        assert_eq!(result, vec![] as Vec<u32>);
    }

    #[test]
    fn test_calculate_timestamps_zero_duration() {
        let settings = create_test_settings(true, 10.0, vec![0, 30, 60, 90]);
        let track_duration = 0.0;

        let result = calculate_timestamps(&settings, track_duration);

        assert_eq!(result, vec![] as Vec<u32>);
    }

    #[test]
    fn test_is_timestamp_valid() {
        assert!(is_timestamp_valid(30, 180.0));
        assert!(is_timestamp_valid(179, 180.0));
        assert!(!is_timestamp_valid(0, 180.0)); // 0 is not valid
        assert!(!is_timestamp_valid(180, 180.0)); // Equal to duration
        assert!(!is_timestamp_valid(200, 180.0)); // Beyond duration
    }

    #[test]
    fn test_get_next_timestamp_index() {
        let timestamps = vec![0, 30, 60, 90];

        assert_eq!(get_next_timestamp_index(0, &timestamps), Some(1));
        assert_eq!(get_next_timestamp_index(2, &timestamps), Some(3));
        assert_eq!(get_next_timestamp_index(3, &timestamps), None); // At end
        assert_eq!(get_next_timestamp_index(10, &timestamps), None); // Beyond end
    }

    #[test]
    fn test_get_prev_timestamp_index() {
        assert_eq!(get_prev_timestamp_index(0), None); // At start
        assert_eq!(get_prev_timestamp_index(1), Some(0));
        assert_eq!(get_prev_timestamp_index(3), Some(2));
    }

    #[test]
    fn test_calculate_elapsed_seconds() {
        let start_time = 1000.0; // ms
        let current_time = 3500.0; // ms

        let elapsed = calculate_elapsed_seconds(start_time, current_time);

        assert_eq!(elapsed, 2.5); // 2.5 seconds
    }

    #[test]
    fn test_should_advance_to_next() {
        assert!(should_advance_to_next(10.0, 10.0)); // Exactly at duration
        assert!(should_advance_to_next(10.5, 10.0)); // Past duration
        assert!(!should_advance_to_next(9.5, 10.0)); // Before duration
    }

    #[test]
    fn test_validate_smart_play_settings() {
        // Valid settings
        let valid = create_test_settings(true, 10.0, vec![0, 30, 60]);
        assert!(validate_smart_play_settings(valid).unwrap());

        // Disabled settings (valid even without timestamps)
        let disabled = create_test_settings(false, 10.0, vec![]);
        assert!(validate_smart_play_settings(disabled).unwrap());

        // Invalid: enabled but no timestamps
        let no_timestamps = create_test_settings(true, 10.0, vec![]);
        assert!(!validate_smart_play_settings(no_timestamps).unwrap());

        // Invalid: zero duration
        let zero_duration = create_test_settings(true, 0.0, vec![0, 30]);
        assert!(!validate_smart_play_settings(zero_duration).unwrap());

        // Invalid: negative duration
        let negative_duration = create_test_settings(true, -5.0, vec![0, 30]);
        assert!(!validate_smart_play_settings(negative_duration).unwrap());
    }

    #[test]
    fn test_default_settings() {
        let default = SmartPlaySettings::default();

        assert!(!default.enabled);
        assert_eq!(default.duration, 10.0);
        assert_eq!(default.timestamps, vec![0, 30, 60, 90]);
    }
}
