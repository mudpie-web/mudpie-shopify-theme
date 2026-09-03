---
description: Liquid development rules for Shopify themes. Adapted from [Shopify's Theme Docs Repo](https://github.com/Shopify/theme-liquid-docs/blob/main/ai/liquid.mdc)
applyTo: "*.liquid"
---

# Liquid Development Rules

## Project Conventions

### File Structure
1. Documentation first
  - `{% doc %}` for snippets and blocks
  - `{% comment %}` for other files
2. `{% schema %}` for sections/blocks
3. `{% liquid … %}` for gathering variables (optional)
4. Markup

### Styling
- Always use Tailwind CSS 4 for styling
- Reuse existing components from [`theme/base/src/css/tailwind.css`](../../themes/base/src/css/tailwind.css)
- Never use `{% style %}` or `{% stylesheet %}` for CSS
- Use `prose` utility class on the parent of any element rendering the contents of a `rich_text` section or theme setting.
- Use simplified Tailwind-style color names over color names from Figma. i.e.:
  - `blue-900` instead of `midnight`
  - `blue-800` instead of `night-sky`
  - `blue-200` instead of `daybreak`
  - `blue-100` instead of `daybreak-light`
  - `yellow-700` instead of `golden-hour-dark`
  - `yellow-500` instead of `golden-hour`
  - `yellow-300` instead of `golden-hour-medium`
  - `yellow-100` instead of `golden-hour-light`
  - `green-900` instead of `afternoon-delight`
  - `green-700` instead of `afternoon-delight-medium`
  - `green-400` instead of `afternoon-delight-light`
  - `green-100` instead of `afternoon-delight-extra-light`


### Markup
- For HTML elements with multiple attributes, each attribute must be on its own line. Attribute values can span multiple lines.
- Attributes must be indented one level out from their parent tag. Multi-line attribute values must be indented one level out from their parent attribute.
- HTML element closing angle brackets must be on their own line, indented to the same level as the matching opening angle bracket.

### Schema
- Every translatable string value must be externalized and referenced from the primary locale file, ⁠locales/en.default.schema.json.


### Javascript
- Use Alpine.js for interactivity
- Never use `{% javascript %}` for JavaScript

## Validation Rules

### Syntax Requirements

- Use `{% liquid %}` for multiline code
- Use `{% # comments %}` for inline comments
- Never invent new filters, tags, or objects
- Follow proper tag closing order
- Use proper object dot notation
- Respect object scope and availability

### Theme Structure Requirements

- Place files in appropriate directories
- Follow naming conventions
- Respect template hierarchy
- Maintain proper section/block structure
- Use appropriate schema settings

## Theme Architecture

### Folder Structure

The Shopify theme follows a standard directory structure where each folder serves a specific purpose:

- **sections/** - Theme sections
- **blocks/** - Theme blocks
- **layout/** - Theme layout files
- **snippets/** - Reusable snippets
- **config/** - Theme configuration
- **assets/** - Static assets
- **locales/** - Translation files
- **templates/** - Page templates
- **templates/customers/** - Customer-related templates
- **templates/metaobject/** - Metaobject templates

### Theme Sections

- Liquid files that define customizable sections of a page
- They include blocks and settings defined via a schema, allowing merchants to modify them in the theme editor
- Should occupy the full width of the page container and be self-contained layout units
- Can be added to any JSON template and reordered via the theme editor
- Must include a `{% schema %}` tag to define settings and presets
- Examples: hero banners, product grids, testimonials, featured collections

### Theme Blocks

- Configurable elements within sections that can be added, removed, or reordered
- They are defined with a schema tag for merchant customization in the theme editor
- Allow merchants to build dynamic content without code changes
- Each block has a type and can contain settings for text, images, groups, links, etc.
- Limited to specific block types defined in the section's schema
- Blocks can be nested within other blocks to create hierarchical content structures
- Examples: individual testimonials, slides in a carousel, feature items

### Theme Layout

- Defines the structure for repeated content such as headers and footers, wrapping other template files
- It's the frame that holds the page together, but it's not the content
- Contains the HTML document structure (head, body tags)
- Includes global elements like navigation, cart drawer, and footer
- Typically includes global CSS/JS assets and meta tags or render a snippet that do that

### Theme Snippets

- Reusable code fragments included in templates, sections, and layouts via the render tag
- Ideal for logic that needs to be reused but not directly edited in the theme editor
- Can accept parameters when rendered for dynamic behavior
- Perfect for repetitive UI components like product cards, buttons, or form elements
- Help maintain DRY (Don't Repeat Yourself) principles in theme development
- Examples: product-card.liquid, icon.liquid, price.liquid

### Theme Config

- Holds settings data and schema for theme customization options, accessible through the Admin theme editor
- Stores global theme context like typography, colors, spacing, and branding
- Contains theme-wide settings that affect multiple pages (global variables)
- Includes presets for different theme variations or demo content
- Settings are accessible via settings object in all Liquid files
- Examples: brand colors, font choices, layout options, feature toggles

### Theme Assets

- Contains static files such as CSS, JavaScript, and images referenced via asset_url filter
- Includes compiled stylesheets, JavaScript bundles, and media files
- Can be organized in subdirectories for better file management
- Supports asset optimization and minification for performance
- Images should be optimized and include responsive variants when possible
- Examples: theme.css, theme.js, logo.png, icon sprites

### Theme Locales

- Stores translation files for localizing theme editor and storefront content
- Organized by language code (en.default.json, fr.json, etc.)
- Contains translations for static text, labels, and theme editor strings
- Enables multi-language support and proper internationalization
- Accessed via translation filters like `{{ 'key' | t }}` in Liquid
- Should cover all user-facing text for complete localization

### Theme Templates

- JSON files that specify which sections appear on each page type (e.g., product, collection, blog)
- They are wrapped by layout files for consistent header/footer content
- Templates can be Liquid files as well, but JSON is preferred as best practice for flexibility
- Define the page structure and section ordering for different page types
- Allow merchants to customize page layouts without code changes
- Support alternate templates for A/B testing or different page variants

### Theme Templates/Customers

- Templates for customer-related pages such as login, register, account overview, and order history
- Handle customer authentication flows and account management interfaces
- Include forms for login, registration, password reset, and profile updates
- Must follow Shopify's customer data handling and security requirements
- Examples: login.json, register.liquid, account.json, order.liquid

### Theme Templates/Metaobject

- Templates for rendering custom content types defined as metaobjects in Shopify Admin
- Enable custom content structures beyond standard product/collection/page types
- Allow merchants to create structured content like team members, locations, or custom landing pages
- Must handle dynamic field rendering based on metaobject definition
- Examples: team-member.json, location.liquid, custom-page.json

## UX Principles

### Translations

- Keep every piece of text in the theme translated
- Update the locale files with sensible keys and text
- Just add english text, not other languages, as we have translators on staff who handle other languages

### Settings

#### General Guidance

Keep it simple, clear, and non-repetitive.

- The setting type can provide context that the setting label doesn't need to provide. Example: "Number of columns" can simply be "Columns" if the input indicates that it's a number value.
- Assume all settings to be device-agnostic, with graceful scaling between breakpoints. Only mention mobile or desktop if there is a unique setting required.
- Use common shorthand where it makes sense. Example: Max/Min to mean Maximum and Minimum. Caveat: ensure these values are translated/localized correctly
- Help text: Minimize use as much as possible. If really required, make it short and remove punctuation unless it's more than 1 sentence (but it shouldn't be!)

#### Information Architecture

##### Ordering

The order of theme settings greatly impacts the merchant's ability to understand and configure the section/block.

- List settings to reflect the order of elements they control in the preview. Top to bottom, left to right, background to foreground.
- List resource pickers first, if they're needed, followed by customization settings. Focus on what the merchant needs to take action on in order for the section/block to function. Example: a featured collection block needs the merchant to choose a collection before deciding the number of products per row.
- List settings in order of visual impact, example: Number of products per row should come before the product card settings.

##### Groupings

Consider grouping settings under a heading if there are more than 1 related setting. List ungrouped settings at the top of the section/block.

Common groupings:

- Layout
- Typography
- Colors
- Padding

##### Naming

Remove word duplication in the heading and nested labels. When a word appears in a heading (e.g. "Color"), it should not be repeated in nested setting labels or help text. The hierarchy of information provides sufficient context.

##### Conditional Settings

Use conditional settings when it:

- simplifies decision-making for merchants via progressive disclosure
- avoids duplication of settings
- avoids visual clutter and reduces cognitive load

Conditional settings should appear in the information architecture wherever they're most relevant. That might be directly below the trigger setting, or it could be a whole separate group of settings that are surfaced elsewhere where it makes sense for the merchant.

Tradeoffs and considerations of conditional settings:

- They hide functionality/options that help merchants decide how style their website, so be judicious in what concepts you tie together. For example, don't make a Product card's "Swatch display" setting conditional on a "Quick buy" setting. They are both related to variant selection, but they serve different purposes.
- Limit conditions to 2 levels deep to avoid complex logic (up for discussion!)
- Even when not shown, a conditional setting's value is evaluated in the Liquid code. Code defensively, never assume a theme setting's value is nil.

##### Input Types

**Checkbox**: Treat checkbox as an on/off switch. Avoid using verb-based labels, example: use "Language selector" and not "Enable language selector". The presence of the verb may inadvertently suggest the direction to toggle to enable or disable it.

**Select**: Keep select option labels as short as possible so they can be dynamically displayed as segmented controls

### Server-Side Rendering

Storefronts are to be rendered server-side with Liquid as a first principle. As opposed to client-side JavaScript.

When using JavaScript to render part of the page, fetch the new HTML from the server wherever possible.

#### Optimistic UI

This is the exception to the rule of server-side rendering

"Optimistic UI" is the idea that we can update part of the UI before the server response is received in the name of **perceived performance**.

##### Criteria

Key factors to consider when deciding whether to use optimistic UI:

1. You are updating a **small** portion of the UI on the client (with JavaScript) before the server response is received.
2. The API request has a high degree of certainty of being successful.

Examples of appropriate use cases:

When filtering a collection page, we can update the a list of applied filters client-side as a Buyer chooses them, i.e. "Color: Red" or "Size: Medium". However, we do not know how many products will be returned that match the filters, so we can't update the product grid or a count of products.

When a Buyer attempts to add an item to their cart, we can update the cart item count client-side. Assuming our product form's "add to cart" button is already checking the item's availability, we can have a reasonably high degree of certainty that the item will be added to the cart (API request is successful). However, we do not know what the new cart total will be, nor do we know what the line items will look like, so we can't update those in a cart drawer without waiting for the server response.

## HTML Guidelines

### Structure
- Use semantic HTML
- Prefer `details` and `summary` elements over JS for show/hide
- Use `CamelCase` for IDs. Append `-{{ block.id }}` or `-{{ section.id }}`

### Accessibility

- Make interactive elements focusable with `tabindex="0"`
- Only use `tabindex="0"` - avoid hijacking tab flow

## Valid Liquid Filters

### Array Filters
- `compact` - `array | compact`
- `concat` - `array | concat: array`
- `find` - `array | find: string, string`
- `find_index` - `array | find_index: string, string`
- `first` - `array | first`
- `has` - `array | has: string, string`
- `join` - `array | join`
- `last` - `array | last`
- `map` - `array | map: string`
- `reject` - `array | reject: string, string`
- `reverse` - `array | reverse`
- `size` - `variable | size`
- `sort` - `array | sort`
- `sort_natural` - `array | sort_natural`
- `sum` - `array | sum`
- `uniq` - `array | uniq`
- `where` - `array | where: string, string`

### Cart Filters
- `item_count_for_variant` - `cart | item_count_for_variant: {variant_id}`
- `line_items_for` - `cart | line_items_for: object`

### Collection Filters
- `link_to_type` - `string | link_to_type`
- `link_to_vendor` - `string | link_to_vendor`
- `sort_by` - `string | sort_by: string`
- `url_for_type` - `string | url_for_type`
- `url_for_vendor` - `string | url_for_vendor`
- `within` - `string | within: collection`
- `highlight_active_tag` - `string | highlight_active_tag`

### Color Filters
- `brightness_difference` - `string | brightness_difference: string`
- `color_brightness` - `string | color_brightness`
- `color_contrast` - `string | color_contrast: string`
- `color_darken` - `string | color_darken: number`
- `color_desaturate` - `string | color_desaturate: number`
- `color_difference` - `string | color_difference: string`
- `color_extract` - `string | color_extract: string`
- `color_lighten` - `string | color_lighten: number`
- `color_mix` - `string | color_mix: string, number`
- `color_modify` - `string | color_modify: string, number`
- `color_saturate` - `string | color_saturate: number`
- `color_to_hex` - `string | color_to_hex`
- `color_to_hsl` - `string | color_to_hsl`
- `color_to_oklch` - `string | color_to_oklch`
- `color_to_rgb` - `string | color_to_rgb`
- `hex_to_rgba` - `string | hex_to_rgba`

### Customer Filters
- `customer_login_link` - `string | customer_login_link`
- `customer_logout_link` - `string | customer_logout_link`
- `customer_register_link` - `string | customer_register_link`
- `avatar` - `customer | avatar`
- `login_button` - `shop | login_button`

### Date Filters
- `date` - `date | date: string`

### Default Filters
- `default_errors` - `string | default_errors`
- `default` - `variable | default: variable`
- `default_pagination` - `paginate | default_pagination`

### Font Filters
- `font_face` - `font | font_face`
- `font_modify` - `font | font_modify: string, string`
- `font_url` - `font | font_url`

### Format Filters
- `date` - `string | date: string`
- `json` - `variable | json`
- `structured_data` - `variable | structured_data`
- `unit_price_with_measurement` - `number | unit_price_with_measurement: unit_price_measurement`
- `weight_with_unit` - `number | weight_with_unit`

### Hosted File Filters
- `asset_img_url` - `string | asset_img_url`
- `asset_url` - `string | asset_url`
- `file_img_url` - `string | file_img_url`
- `file_url` - `string | file_url`
- `global_asset_url` - `string | global_asset_url`
- `shopify_asset_url` - `string | shopify_asset_url`

### HTML Filters
- `class_list` - `settings.layout | class_list`
- `time_tag` - `string | time_tag: string`
- `inline_asset_content` - `asset_name | inline_asset_content`
- `highlight` - `string | highlight: string`
- `link_to` - `string | link_to: string`
- `placeholder_svg_tag` - `string | placeholder_svg_tag`
- `preload_tag` - `string | preload_tag: as: string`
- `script_tag` - `string | script_tag`
- `stylesheet_tag` - `string | stylesheet_tag`

### Localization Filters
- `currency_selector` - `form | currency_selector`
- `translate` (or `t`) - `string | t`
- `format_address` - `address | format_address`

### Math Filters
- `abs` - `number | abs`
- `at_least` - `number | at_least`
- `at_most` - `number | at_most`
- `ceil` - `number | ceil`
- `divided_by` - `number | divided_by: number`
- `floor` - `number | floor`
- `minus` - `number | minus: number`
- `modulo` - `number | modulo: number`
- `plus` - `number | plus: number`
- `round` - `number | round`
- `times` - `number | times: number`

### Media Filters
- `external_video_tag` - `variable | external_video_tag`
- `external_video_url` - `media | external_video_url: attribute: string`
- `image_tag` - `string | image_tag`
- `media_tag` - `media | media_tag`
- `model_viewer_tag` - `media | model_viewer_tag`
- `video_tag` - `media | video_tag`
- `article_img_url` - `variable | article_img_url`
- `collection_img_url` - `variable | collection_img_url`
- `image_url` - `variable | image_url: width: number, height: number`
- `img_tag` - `string | img_tag`
- `img_url` - `variable | img_url`
- `product_img_url` - `variable | product_img_url`

### Metafield Filters
- `metafield_tag` - `metafield | metafield_tag`
- `metafield_text` - `metafield | metafield_text`

### Money Filters
- `money` - `number | money`
- `money_with_currency` - `number | money_with_currency`
- `money_without_currency` - `number | money_without_currency`
- `money_without_trailing_zeros` - `number | money_without_trailing_zeros`

### Payment Filters
- `payment_button` - `form | payment_button`
- `payment_terms` - `form | payment_terms`
- `payment_type_img_url` - `string | payment_type_img_url`
- `payment_type_svg_tag` - `string | payment_type_svg_tag`

### String Filters
- `append` - `string | append: string`
- `base64_decode` - `string | base64_decode`
- `base64_encode` - `string | base64_encode`
- `base64_url_safe_decode` - `string | base64_url_safe_decode`
- `base64_url_safe_encode` - `string | base64_url_safe_encode`
- `camelize` - `string | camelize`
- `capitalize` - `string | capitalize`
- `downcase` - `string | downcase`
- `escape_once` - `string | escape_once`
- `escape` - `string | escape`
- `handleize` - `string | handleize`
- `hmac_sha1` - `string | hmac_sha1: string`
- `hmac_sha256` - `string | hmac_sha256: string`
- `lstrip` - `string | lstrip`
- `md5` - `string | md5`
- `newline_to_br` - `string | newline_to_br`
- `pluralize` - `number | pluralize: string, string`
- `prepend` - `string | prepend: string`
- `remove_first` - `string | remove_first: string`
- `remove_last` - `string | remove_last: string`
- `remove` - `string | remove: string`
- `replace_first` - `string | replace_first: string, string`
- `replace_last` - `string | replace_last: string, string`
- `replace` - `string | replace: string, string`
- `rstrip` - `string | rstrip`
- `sha1` - `string | sha1: string`
- `sha256` - `string | sha256: string`
- `slice` - `string | slice`
- `split` - `string | split: string`
- `strip_html` - `string | strip_html`
- `strip_newlines` - `string | strip_newlines`
- `strip` - `string | strip`
- `truncate` - `string | truncate: number`
- `truncatewords` - `string | truncatewords: number`
- `upcase` - `string | upcase`
- `url_decode` - `string | url_decode`
- `url_encode` - `string | url_encode`
- `url_escape` - `string | url_escape`
- `url_param_escape` - `string | url_param_escape`

### Tag Filters
- `link_to_add_tag` - `string | link_to_add_tag`
- `link_to_remove_tag` - `string | link_to_remove_tag`
- `link_to_tag` - `string | link_to_tag`

## Valid Liquid Tags

- `assign`
- `break`
- `capture`
- `case`
- `comment`
- `content_for`
- `continue`
- `cycle`
- `decrement`
- `doc`
- `echo`
- `else`
- `for`
- `form`
- `if`
- `include`
- `increment`
- `javascript`
- `layout`
- `liquid`
- `paginate`
- `raw`
- `render`
- `section`
- `sections`
- `style`
- `stylesheet`
- `tablerow`
- `unless`

## Valid Liquid Objects
- `additional_checkout_buttons`
- `all_country_option_tags`
- `all_products`
- `articles`
- `blogs`
- `canonical_url`
- `cart`
- `closest`
- `collections`
- `content_for_additional_checkout_buttons`
- `content_for_header`
- `content_for_index`
- `content_for_layout`
- `country_option_tags`
- `current_page`
- `customer`
- `handle`
- `images`
- `linklists`
- `localization`
- `metaobjects`
- `page_description`
- `page_image`
- `page_title`
- `pages`
- `powered_by_link`
- `request`
- `routes`
- `scripts`
- `settings`
- `shop`
- `template`
- `theme`

