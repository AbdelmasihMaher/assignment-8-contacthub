ContactHub - Smart Contact Manager

How to run:
1. Extract the ZIP file.
2. Open the contacthub folder in Visual Studio Code.
3. Keep profile-avatar.png in the same folder as index.html.
4. Open index.html in your browser, or use the Live Server extension.
5. Internet connection is required for Google Fonts, Font Awesome, and SweetAlert2 CDN.

Features:
- Add, update, and delete contacts
- Search by name, phone, or email
- Favorites and emergency contact flags
- Call and email links (tel: and mailto:)
- Form validation and duplicate phone prevention
- LocalStorage persistence
- Optional contact photo (stored in LocalStorage as a data URL)

All contact data is stored locally in the browser used to run the app.

Action buttons:
- Phone icon uses href="tel:..." and opens the calling-app chooser configured by the browser/operating system.
- Email icon uses href="mailto:..." and opens the configured email app. The email icon appears when an email address is saved for that contact.
