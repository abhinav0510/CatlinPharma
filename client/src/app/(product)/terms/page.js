"use client";

import PolicyPage from '../../../components/site/PolicyPage';

export default function Terms() {
  return (
    <PolicyPage title="Terms & conditions" settingKey="terms_conditions">
      {({ brand }) => (
        <>
          <p>By using this website of {brand.name} you accept these terms.</p>
          <h2>Information, not medical advice</h2>
          <p>Product information on this website is general. It is not a diagnosis, a prescription or a substitute for advice from a doctor or pharmacist. Always read the label and the leaflet supplied with the medicine. Never start, change or stop a treatment because of something you read here.</p>
          <h2>Prescription medicines</h2>
          <p>Prescription medicines may be dispensed only against a valid prescription from a registered medical practitioner. This website does not sell medicines.</p>
          <h2>Availability</h2>
          <p>Products, pack sizes and specifications can change. A listing here is not an offer to sell and does not mean the product is approved or available in every region.</p>
          <h2>Content and links</h2>
          <p>Text, images and trademarks belong to {brand.name} or their owners and may not be reused without permission. We are not responsible for the content of websites we link to.</p>
          <h2>Law</h2>
          <p>These terms are governed by the laws of India.</p>
        </>
      )}
    </PolicyPage>
  );
}
