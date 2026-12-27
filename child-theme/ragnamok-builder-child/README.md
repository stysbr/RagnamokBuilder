# Ragnamok Builder Child Theme

Official starter child theme for **Ragnamok Builder**. Use it to safely customize styles, JavaScript, PHP hooks, and templates without losing your changes during parent theme updates.

## Requirements
- **Ragnamok Builder** parent theme installed inside `wp-content/themes/ragnamok-builder`
- WordPress `6.4+`
- PHP `8.2+`

> **Note:** The `Template:` field in `style.css` points to `ragnamok-builder`. If you renamed the parent theme folder on your server, update `Template:` to match that exact folder name.

## Installation
1. In WordPress Admin, go to **Appearance → Themes → Add New → Upload Theme**.
2. Upload `ragnamok-builder-child.zip`.
3. Click **Install Now**, then **Activate**.

## Customization
- **Quick CSS:** Edit `style.css`
- **Extended CSS:** Edit `assets/css/custom.css` (auto-enqueued with cache busting)
- **Custom JS:** Edit `assets/js/custom.js` (auto-enqueued with `defer` in the footer)
- **Custom PHP / Hooks:** Edit `functions.php`

## License
GPLv2 or later — [mohalfan](https://mohalfan.netlify.app)
