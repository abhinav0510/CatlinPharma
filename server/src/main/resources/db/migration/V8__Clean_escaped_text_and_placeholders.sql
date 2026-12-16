-- Plain-text fields used to be stored HTML-escaped ("R&amp;D"), and were shown that way.
UPDATE products SET
  name = REPLACE(REPLACE(REPLACE(name,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  description = REPLACE(REPLACE(REPLACE(description,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  detailed_description = REPLACE(REPLACE(REPLACE(detailed_description,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  ingredients = REPLACE(REPLACE(REPLACE(ingredients,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  usage_instructions = REPLACE(REPLACE(REPLACE(usage_instructions,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  side_effects = REPLACE(REPLACE(REPLACE(side_effects,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  pack_size = REPLACE(REPLACE(REPLACE(pack_size,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  image_url = REPLACE(image_url,'&amp;','&'),
  brochure_url = REPLACE(brochure_url,'&amp;','&');
UPDATE categories SET
  name = REPLACE(REPLACE(REPLACE(name,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  headline = REPLACE(REPLACE(REPLACE(headline,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  description = REPLACE(REPLACE(REPLACE(description,'&lt;','<'),'&gt;','>'),'&amp;','&');
UPDATE blogs SET
  title = REPLACE(REPLACE(REPLACE(title,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  short_description = REPLACE(REPLACE(REPLACE(short_description,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  image_url = REPLACE(image_url,'&amp;','&'),
  image_link = REPLACE(image_link,'&amp;','&');
UPDATE gallery_posts SET
  title = REPLACE(REPLACE(REPLACE(title,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  image_urls = REPLACE(image_urls,'&amp;','&');
UPDATE jobs SET
  position = REPLACE(REPLACE(REPLACE(position,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  location = REPLACE(REPLACE(REPLACE(location,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  experience = REPLACE(REPLACE(REPLACE(experience,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  salary = REPLACE(REPLACE(REPLACE(salary,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  description = REPLACE(REPLACE(REPLACE(description,'&lt;','<'),'&gt;','>'),'&amp;','&');
UPDATE inquiries SET
  name = REPLACE(REPLACE(REPLACE(name,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  subject = REPLACE(REPLACE(REPLACE(subject,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  message = REPLACE(REPLACE(REPLACE(message,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  additional_info = REPLACE(REPLACE(REPLACE(additional_info,'&lt;','<'),'&gt;','>'),'&amp;','&'),
  status = IF(is_read, 'CONTACTED', 'NEW');
UPDATE settings SET setting_value = REPLACE(REPLACE(REPLACE(setting_value,'&lt;','<'),'&gt;','>'),'&amp;','&')
  WHERE setting_key NOT LIKE 'about\_%' OR setting_key = 'about_text' OR setting_key LIKE '%\_title';

-- Seeded sample values that were shown to the public as if they were real.
UPDATE settings SET setting_value = '' WHERE
     (setting_key = 'contact_phone' AND setting_value = '+91 99999 99999')
  OR (setting_key = 'facebook_url'  AND setting_value = 'https://facebook.com')
  OR (setting_key = 'twitter_url'   AND setting_value = 'https://twitter.com')
  OR (setting_key = 'linkedin_url'  AND setting_value = 'https://linkedin.com');
