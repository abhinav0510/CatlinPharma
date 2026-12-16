"use client";

import PolicyPage from '../../../components/site/PolicyPage';

export default function PrivacyPolicy() {
  return (
    <PolicyPage title="Privacy policy" settingKey="privacy_policy">
      {({ settings, brand }) => (
        <>
          <p>This policy explains what {brand.name} does with the personal data you give us through this website.</p>
          <h2>What we collect</h2>
          <p>Only what you type into our forms: your name, e-mail address, phone number and message, the product you ask about, and for job applications the profile link you share. If you report a side effect, your report may include health information.</p>
          <h2>Why we use it</h2>
          <ul>
            <li>to answer your inquiry, dealership request or job application;</li>
            <li>to follow up safety reports and meet our legal duties about medicine safety;</li>
            <li>to send our newsletter, if you subscribed to it.</li>
          </ul>
          <p>We use your data because you gave consent when you sent the form. You can withdraw consent at any time. We do not sell personal data.</p>
          <h2>Who can see it</h2>
          <p>Authorised staff of {brand.name} and the service providers that host this website and deliver our e-mail. Safety reports may be shared with the medicines authorities when the law requires it.</p>
          <h2>How long we keep it</h2>
          <p>As long as needed to handle your request, and longer only where the law requires it, for example for safety reports.</p>
          <h2>Your rights</h2>
          <p>You may ask to see, correct or delete your personal data, or withdraw your consent{settings.contact_email
            ? <>, by writing to <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></>
            : ' through our contact form'}.</p>
          <h2>Cookies</h2>
          <p>This website sets no advertising or analytics cookies. Fonts and icons may be loaded from Google Fonts, which receives your IP address when that happens.</p>
        </>
      )}
    </PolicyPage>
  );
}
