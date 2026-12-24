## 1.0.3 — 2026-12-24

Ba sửa đổi nhỏ, không thêm khoá nào, không đổi mục đích script.

| # | Thay đổi | Lý do |
|---|---|---|
| 1 | `[Header Rewrite]` xoá `If-None-Match` trên request tới `firebaseremoteconfig.googleapis.com` | App giữ ETag cũ và gửi kèm, Google trả `304` không có body → script không có gì để sửa. Mục 1.0.1 chỉ xoá ETag của RevenueCat, thiếu cái này. |
| 2 | `UA_PATTERN` đổi thành `/\bLocket|com\.locketcamera/i` | Bản 1.0.2 siết quá tay (`^Locket/(...)`): UA kiểu `LocketCamera/1.0` sẽ hụt. Bản này chặn `NotLocket` (không có biên từ) nhưng vẫn nhận `Locket`, `LocketCamera`, `Locket-iOS/...`, `com.locketcamera...`. |
| 3 | `tools/pin-version.sh` sinh thêm cặp `.conf` dùng `cdn.jsdelivr.net/gh/hodaiduong/locket-config@<sha>/...` | Mạng VN hay chặn `raw.githubusercontent.com`; script không tải được thì không Gold. |
| 4 | README: sửa owner `daiho007` → `hodaiduong` (4 chỗ còn sót) | Tránh copy sai URL |

# CHANGELOG

## 1.0.1 — 2026-12-21

Bản này thu hẹp phạm vi của gói, đổi hosting sang GitHub Raw khoá theo commit SHA,
và bỏ toàn bộ các thay đổi không cần thiết. Không đổi mục đích kỹ thuật của script:
vẫn chỉ sửa nội dung response trên máy trước khi app đọc.

### Đối chiếu với 14 yêu cầu

| # | Yêu cầu | Đã làm | Ở đâu |
|---|---|---|---|
| 1 | Hosting GitHub Raw, không Pages/CNAME/tên miền | Bỏ `CNAME`, `.nojekyll`, `index.html`; `script-path` trỏ `raw.githubusercontent.com/daiho007/locket-config/<sha>/...` | `configs/*.conf`, `README.md` mục 2 và 6 |
| 2 | Repository `daiho007/locket-config` | Đã dùng đúng owner/repo trong cả hai file `.conf` | `configs/locket.conf`, `configs/locket-mitm-on.conf` |
| 3 | Khoá phiên bản bằng commit SHA | Placeholder `__COMMIT_SHA__` + `tools/pin-version.sh` kiểm tra đủ 40 ký tự hex, sinh `configs/pinned/*.conf` | `tools/pin-version.sh` |
| 4 | Phạm vi dữ liệu tối thiểu, không can thiệp project Firebase hay app khác | Chỉ ghi 4 khoá trong `entries`; mỗi script chỉ chạy cho đúng 1 hostname và `User-Agent` chứa `Locket`; không gọi vào project nào | `js/locket-remoteconfig.js`, `js/locket-revenuecat.js` |
| 5 | Không xử lý response lỗi / sai cấu trúc | Status phải là `200`; JSON lỗi, thiếu `entries`/`subscriber`, sai kiểu → trả nguyên body | cả 2 file `js/` |
| 6 | Bỏ danh bạ, số điện thoại, quyền theo dõi, thông báo, debug, CDN, storage bucket, cache, privacy | 211 khoá bị bỏ khỏi `LOCKET_ENTRIES` (Phụ lục A) | `js/locket-remoteconfig.js` |
| 7 | Không đổi / vô hiệu hoá cơ chế bảo mật | Không còn khoá `sentry_*`, `keychain*`, `request_att_permission`, `privacy_choices_setting`; không sửa header bảo mật, không pinning giả | `README.md` mục 3 |
| 8 | Không gửi dữ liệu ra ngoài, không log dữ liệu nhạy cảm, không tải mã động | Không `fetch`/`XHR`/`$httpClient`, không `console`, không ghi file, không `eval`/`new Function`/`import()` | `README.md` mục 3, `tools/verify.sh` bước 4 |
| 9 | Không dùng server Zaka hay tài nguyên bên thứ ba không cần thiết | Bỏ `dns-server` tuỳ chỉnh; bỏ CDN rewrite; hostname còn lại chỉ 3: raw.githubusercontent.com, 2 API của Locket | `configs/*.conf`, `DOMAINS.md` |
| 10 | MITM tắt mặc định, không CA/private key | `locket.conf`: `enable = false`; gói không có file chứng chỉ nào | `configs/locket.conf` |
| 11 | Giới hạn kích thước response và thời gian chạy | 262144 ký tự và 800 ms trong script; `max-size=262144,timeout=10` trong `.conf` | cả 2 file `js/`, `configs/*.conf` |
| 12 | README mô tả đúng những gì mã thực sự làm | Viết lại toàn bộ, liệt kê từng khoá được ghi và từng việc không làm | `README.md` mục 2, 3 |
| 13 | CHANGELOG, danh sách thay đổi, SHA256SUMS mới | File này + Phụ lục A + `SHA256SUMS.txt` tính lại | `CHANGELOG.md`, `SHA256SUMS.txt` |
| 14 | Xuất ZIP để tự kiểm tra và tự upload | Gói `locket-config-v1.0.1.zip`, không cần token/mật khẩu/quyền quản trị | file zip |

### Hosting

- Bỏ `CNAME` (`config.iamduonq.id.vn`), bỏ `.nojekyll`, bỏ `index.html`.
- Không còn yêu cầu GitHub Pages, không còn yêu cầu bản ghi DNS.
- `script-path` đổi từ `https://config.iamduonq.id.vn/js/...` sang
  `https://raw.githubusercontent.com/daiho007/locket-config/__COMMIT_SHA__/js/...`.
- Thêm khoá phiên bản theo commit: file `.conf` gốc chứa `__COMMIT_SHA__`, lệnh
  `sh tools/pin-version.sh <sha>` sinh bản đã pin. Không có cơ chế tự cập nhật,
  không có `update-url`.

### `js/locket-remoteconfig.js`

- Giảm `LOCKET_ENTRIES` từ **215 khoá** xuống còn **4 khoá** được ghi:
  `feature_gates`, `camera`, `camera_roll`, `longer_camera_roll_videos_enabled`.
  211 khoá còn lại bị bỏ hoàn toàn (Phụ lục A).
- `feature_gates` không còn bị ghi đè cả chuỗi: chỉ 15 khoá Gold được đặt thành
  `"enabled"`, mọi khoá khác trong chuỗi JSON đó giữ nguyên của server.
- `camera` và `camera_roll` không còn bị thay nguyên object: chỉ 2 và 5 khoá con về
  thời lượng được ghi, các khoá khác (`quality_mbps`, `ultra_wide`, `telephoto`,
  `srgb`, `lanczos`, `flash_button`, `volume_button`...) giữ nguyên.
- Bỏ `quality_mbps = 0.6` và các giá trị làm giảm chất lượng ảnh/video: 1.0.1 không
  hạ chất lượng tải lên, không đụng `upload_*`.
- Bỏ `storage_bucket`, `storage_bucket_video`, `camera_filter_storage_bucket` và
  `cdn_domain_replacements*`: không trỏ dữ liệu sang bucket/CDN nào.
- Bỏ toàn bộ `*_cache*`, `refresh_interval`, `*_ttl*`: không đổi thời gian cache.
- Bỏ toàn bộ khoá danh bạ/số điện thoại/gợi ý bạn bè (`show_all_contacts`,
  `populate_phone_numbers_from_suggest_friends`, `group_contact_invites_enabled`,
  `prompt_contact_permissions_on_search`, `username_suggestions_enabled`...).
- Bỏ toàn bộ khoá quyền hệ thống và quyền riêng tư (`request_att_permission`,
  `onboarding_contact_permission_step`, `privacy_choices_setting`,
  `chat_read_receipts*`, `screenshot_history_sharing_enabled`...).
- Bỏ toàn bộ khoá thông báo (`notification_*`, `notify_moment_views`,
  `daily_reminder_config`, `live_activity_*`, `push_*`).
- Bỏ toàn bộ khoá debug và telemetry (`debug_section_in_profile_menu`,
  `history_ads_debug_menu`, `sentry_*`, `nimbus_*`, `internal_*`).
- Thêm kiểm tra status: chỉ xử lý `200`. Mọi `3xx`/`4xx`/`5xx` trả nguyên body.
- Thêm kiểm tra host: `Host` header và URL phải khớp
  `firebaseremoteconfig.googleapis.com`; lệch → trả nguyên body.
- Thêm kiểm tra cấu trúc: JSON lỗi, gốc không phải object, `entries` thiếu hoặc sai
  kiểu → trả nguyên body, không tạo cấu trúc mới ngoài `feature_gates`.
- Thêm giới hạn: body > 262144 ký tự → trả nguyên body; vượt 800 ms → trả nguyên body.
- Thêm xử lý body rỗng/không phải string → `$done({})`.
- Bọc `try/catch` cho toàn bộ phần ghi: lỗi bất kỳ → trả nguyên body.

### `js/locket-revenuecat.js`

- Không còn dựng lại object entitlement từ đầu. Nếu `Gold` đã có, chỉ đổi 2 trường
  (`expires_date`, `grace_period_expires_date`), giữ nguyên các trường còn lại.
- Nếu `Gold` chưa có, tạo mới với đúng 4 trường như 1.0.0 đã làm.
- Không đụng `subscriptions`, `non_subscriptions`, `original_app_user_id`,
  `attributes`, receipt hay entitlement khác.
- Thêm kiểm tra status `200`, kiểm tra `Host`, kiểm tra đường dẫn
  `/v1/receipts` hoặc `/v1/subscribers/<id>`.
- Thêm giới hạn 262144 ký tự và 800 ms.
- Thêm kiểm tra cấu trúc: JSON lỗi, thiếu `subscriber`, `subscriber` sai kiểu →
  trả nguyên body.
- Nếu không có gì thay đổi → trả nguyên body (1.0.0 luôn stringify lại).

### File cấu hình

- `[General]`: bỏ `ipv6` và `dns-server` (không còn trỏ DNS sang `1.1.1.1`,
  `8.8.8.8`, `9.9.9.9`). Giữ `bypass-system`, `skip-proxy`, `tun-excluded-routes`.
- `[Script]`: thêm `max-size=262144`, giảm `timeout` từ 60 xuống 10, `script-path`
  trỏ GitHub Raw theo commit SHA.
- `[MITM]`: giữ nguyên nguyên tắc chỉ 2 hostname; `locket.conf` đặt `enable = false`.
- `[Header Rewrite]`: giữ nguyên việc xoá `x-revenuecat-etag` trên request (không
  thêm header, không gửi dữ liệu đi đâu).
- `[Rule]`: giữ `FINAL,DIRECT`.

### File thêm

- `CHANGELOG.md`
- `DOMAINS.md` (cập nhật lại theo hosting mới)
- `tools/pin-version.sh` — ghi commit SHA vào 2 file `.conf`
- `tools/verify.sh` — kiểm tra checksum, liệt kê hostname, kiểm tra không có
  chứng chỉ/key, kiểm tra script không có lời gọi mạng / mã động / log

### File bỏ

- `CNAME` — không dùng tên miền riêng
- `.nojekyll` — không dùng GitHub Pages
- `index.html` — không cần trang Pages

### Ghi chú khi nâng lên 1.0.2

Nếu Locket đổi schema và tính năng không còn mở, thêm đúng khoá cần thiết vào
`SCALAR_ENTRIES` hoặc `JSON_ENTRIES` trong `js/locket-remoteconfig.js`, không dựng
lại danh sách 215 khoá của 1.0.0.

---

## Phụ lục A — 211 khoá đã bỏ khỏi `LOCKET_ENTRIES`

Danh sách đầy đủ, lấy trực tiếp từ `js/locket-remoteconfig.js` của bản 1.0.0, trừ 4
khoá được giữ (`feature_gates`, `camera`, `camera_roll`,
`longer_camera_roll_videos_enabled`). 1.0.1 không còn ghi bất kỳ khoá nào trong
danh sách này.

```
  activity_bar_enabled, android_subscribe_gold_button_enabled, android_widget_frame_event_enabled, audio_session_deactivation_enabled,
  beta_features_enabled, birthday_feature_config, blocked_users_cached_sync_enabled, calendar_delete_moment_enabled,
  calendar_friend_birthdays, calendar_rewind_enabled, camera_filter_fetch_cache_max_age_seconds, camera_filter_storage_bucket,
  camera_microphone_enabled, camera_multitasking_access_enabled, camera_roll_preview_enabled, camera_roll_video_enabled,
  camera_roll_video_trimming_enabled, camera_roll_video_upload_enabled, camera_styles_enabled, camera_styles_premium,
  camera_try_again_button_enabled, camera_viewfinder_shop_button_hidden, camera_volume_button_enabled, caption_interaction_tips_enabled,
  captions_enabled, capture_classification_config, cdn_domain_replacements, cdn_domain_replacements_video,
  celebrity_inbox_enabled, celebrity_inbox_limit, celebrity_vip_qr_redemption_enabled, change_password_enabled,
  chat_hyperlink_enabled_mode, chat_list_friend_request_reminders_enabled, chat_reactions_enabled, chat_read_receipts,
  chat_read_receipts_mark_as_delivered_extension, conversation_drafts_enabled, conversation_reactions, conversations_enabled,
  custom_profile_pics, daily_reminder_config, debug_section_in_profile_menu, efficient_history_cache_invalidation,
  emoji_friend_suggestions, fetch_moments_in_conversation, fetch_users_from_cloud_function, firestore_refresh_v2,
  firestore_refresh_v3, friend_limit_geo_override, friend_limit_mode, friend_locket_count_config,
  friend_suggestions_v2, friends_cache_max_age_sec, friends_sheet_locket_count_config, friends_sheet_prioritize_pending_requests,
  get_latest_moment_v2, get_moment_views_as_cloud_function, group_contact_invites_enabled, group_creation_enabled,
  group_scrapbook_config, groups_enabled, groups_onboarding_accept_invite_preview_enabled, groups_user_limit,
  help_center, hide_chat_button, hide_friends_enabled, hide_invite_links,
  hide_skip_contacts, history_activity_reply_enabled, history_ad_log_displayed_on_background, history_ads_debug_menu,
  history_ads_dynamic_insertion, history_ads_floor_price, history_ads_floor_price_att, history_ads_mode,
  history_ads_nimbus_formats, history_ads_nimbus_interceptors, history_ads_prefetch_count, history_ads_prefetch_immediate,
  history_ads_prefetch_reroute, history_ads_refresh_prefetch_on_foreground, history_cache_age_days, history_undo_send_enabled,
  image_cache_max_age_sec, image_cache_max_size, image_cache_use_shared, image_fetch_cache,
  improved_friend_suggestions, internal_camera_roll_video_upload_enabled, invite_link_preview_variant, join_community_enabled,
  join_testflight_enabled, journal_activity_bar_enabled, journal_settings, keychain_access_retries,
  link_caption_enabled, link_caption_link_enabled, liquid_glass_navigation_enabled, live_activity_onboarding,
  live_activity_onboarding_variant, live_activity_remove_stale_start_token, live_photos, locket_yearbook_story_sharing_encouraged,
  lunar_new_year_app_icon_enabled, max_friends_count, memory_share_enabled, messages_integration,
  microphone_enabled, moment_reactions_v2, moment_upload_queue_persistence_v2, moment_views_enabled,
  moment_views_v2, music_caption_enabled, music_caption_song_preview_enabled, new_friends_monitoring_enabled,
  nimbus_cancellable_requests, nimbus_errors_logged_override, notification_preferences, notification_preferences_live_activities,
  notification_reply_body_visible, notify_moment_views, onboarding_contact_permission_step, overlay_button_config,
  overlay_dynamic_captions, overlay_holiday_captions, overlay_navigator_enabled, overlay_status_captions,
  overlays_config, overlays_v2_config, paywall_presentation_config, persist_onboarding_step,
  populate_phone_numbers_from_suggest_friends, privacy_choices_setting, profile_badge_visible, profile_menu_v2_enabled,
  prompt_contact_permissions_on_search, prompt_notification_permissions_after_friending, qr_code_config, qr_code_discovery_tooltips_enabled,
  record_moment_views, refresh_interval, register_live_activity_push_to_start_token, reply_prototype_enabled,
  request_att_permission, review_caption_location_enabled, rollcall_comment_actions, rollcall_comment_replies,
  rollcall_confirm_skip_tagging, rollcall_enabled, rollcall_memories_streaks_enabled, rollcall_profile_button,
  rollcall_profile_memories_enabled, rollcall_prompt_export_after_share, rollcall_tap_to_tag_enabled, safety_center,
  screenshot_history_sharing_enabled, send_to_self_only_mode, sentry_network_tracing, sentry_performance_tracking,
  sentry_profiles_sample_rate, sentry_sample_rate, sentry_trace_sample_rate, share_history_config,
  share_history_prompt_enabled, show_all_contacts, show_friend_limit_on_cam, show_friend_suggestions_by_default,
  show_invite_suggestions, show_no_friends_bottom_sheet, signup_allow_skip_add_friends, signup_custom_profile_picture,
  signup_max_friends_count, soft_friend_limit_threshold_count, storage_bucket, storage_bucket_video,
  streak_config, streak_reminders, support_v2, time_travel_rewind_v2_enabled,
  timestamp_based_history_fetches, typing_indicators_enabled, unsend_message_enabled, upload_main,
  upload_main_image_quality, upload_main_image_size, upload_thumbnail_image_quality, upload_thumbnail_image_size,
  upload_use_heif_thumbnail, upload_use_webp_thumbnail, upload_use_webp_thumbnails, upsell_features,
  use_doc_dir_for_image_cache, use_thumbnails_for_sharing, use_thumbnails_in_timeline, user_cache_max_age_sec,
  user_data_export_enabled, username_suggestions_enabled, video_sound_enabled, widget_badge_enabled,
  widget_badge_v2, widget_custom_frame, widget_frame_event_max_images, widget_frame_events_disabled,
  widget_last_sent_indicator, widget_looping_mode, widget_pick_friend, widget_pick_special,
  widget_stale_state_enabled, widget_sync_token_reload_mode, zoom_enabled
```

Đếm nhanh trong gói:

```sh
grep -c '"' js/locket-remoteconfig.js        # không dùng để đếm khoá
sed -n '/^var GOLD_GATES/,/^];/p' js/locket-remoteconfig.js
sed -n '/^var SCALAR_ENTRIES/,/^};/p' js/locket-remoteconfig.js
sed -n '/^var JSON_ENTRIES/,/^};/p' js/locket-remoteconfig.js
```

---

## Phụ lục B — tự đối chiếu 1.0.0 và 1.0.1

Nếu bạn còn bản `locket-config-v1.0.0.zip`:

```sh
unzip -q locket-config-v1.0.0.zip -d old
shasum -a 256 -c old/locket-config-1.0.0/SHA256SUMS.txt     # bản cũ tự khớp
diff -u old/locket-config-1.0.0/js/locket-remoteconfig.js js/locket-remoteconfig.js
diff -u old/locket-config-1.0.0/js/locket-revenuecat.js   js/locket-revenuecat.js
diff -u old/locket-config-1.0.0/configs/locket.conf       configs/locket.conf
```

`diff` của file Remote Config sẽ cho thấy toàn bộ 211 khoá bị bỏ và phần kiểm tra
status / host / kích thước / thời gian được thêm vào.
