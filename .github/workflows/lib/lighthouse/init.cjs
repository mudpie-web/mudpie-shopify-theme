/**
 * @param {puppeteer.Browser} browser
 * @param {{url: string, options: LHCI.CollectCommand.Options}} context
 */
module.exports = async (browser, context) => {
  // Start logging early, to help debug issues
  console.log('Cookie Prep: Initializing');

  // Check if the PREVIEW_URL environment variable is set
  if (process.env.PREVIEW_URL === undefined) {
    throw new Error('PREVIEW_URL environment variable is not set');
  }
  console.log('Cookie Prep: Preview URL:', process.env.PREVIEW_URL);

  // Use the preview URL, and set the Preview Bar to be hidden
  const previewUrl = new URL(process.env.PREVIEW_URL);

  // Double-check that we have a preview_theme_id
  if (!previewUrl.searchParams.has('preview_theme_id')) {
    throw new Error('PREVIEW_URL must contain a preview_theme_id');
  }

  // Hide the Preview Bar
  previewUrl.searchParams.set('pb', 0);
  console.log('Cookie Prep: Hiding Preview Bar:', previewUrl.toString());

  // Launch browser for LHCI
  console.log('Cookie Prep: Starting Browser');
  const page = await browser.newPage();

  // Navigate to the preview URL
  console.log('Cookie Prep: Setting Cookies');
  await page.goto(previewUrl.toString());

  // Detect if we've been redirected to the password page
  if (page.url().includes('/password')) {
    console.error("Cookie Prep: Redirected to password page.");

    // Check for the presence of the key query parameter
    if (previewUrl.searchParams.has('key')) {
      console.error("Cookie Prep: Store password has been changed. Retrieve the new key from the store admin, and update the storefront.digest property in tricky.config.js");
    } else {
      console.error("Cookie Prep: Retrieve the value of the `storefront_digest` cookie, and set it in tricky.config.js as the value of the `storefront.digest` property.");
    }

    await page.close();
    throw new Error("Redirected to password page.");
  }
  console.log('Cookie Prep: Confirmed Password Page Bypass');

  // Close session for next run
  await page.close();
};
