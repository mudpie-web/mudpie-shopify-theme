---
description: Alpine usage in Shopify themes for interactivity
applyTo: "*.liquid"
---

# Alpine.js Usage in Liquid files

## Project Conventions
- Never use `x-data` with an object literal.
- All component logic must be defined in separate JavaScript files.
- Load Alpine entrypoint files with the `x-load-src` directive.
- Pass Liquid data to Alpine components via object assignment:
  ```html
  <div
    x-load="visible"
    x-load-src="{{ 'build.my-component.min.js' | asset_url }}"
    x-data="myComponent({
      id: {{ product.id | json | escape }},
    })"
  >
    ...
  </div>
  ```
- Always chain the `json` and `escape` liquid filters when passing Liquid values to expressions in Alpine directives.
- Always use shorthand syntax for directives (e.g., `:disabled` or `@click`)
- Do not bind `:class` to toggle classes based on state; instead:
  - Prefer native HTML attributes like `:disabled`, `:aria-checked`, etc.
    - if none are suitable, use `data-` attributes`
  - Style with Tailwind CSS variants. e.g.: `disabled:` or `data-active`:
    ```html
    <button
      :disabled="isDisabled"
      class="btn disabled:cursor-not-allowed"
    >
      Click me
    </button>
    ```
- Only bind `:style` for the purposes of binding Alpine values to CSS variables.

## Directives
- Alpine.js directives are HTML attributes that begin with `x-` and contain JavaScript expressions.
- The directive system establishes reactive connections between DOM elements and data.

### Core Directive Categories

Alpine's core directives can be categorized by their primary function:

| Category | Directives | Purpose |
|----------|------------|---------|
| **Data Scope** | `x-data` | Component state initialization |
| **Data Binding** | `x-model`, `x-bind` | Two-way and one-way data binding |
| **Control Flow** | `x-for`, `x-if`, `x-show` | Conditional rendering and iteration |
| **Event Handling** | `x-on` | Event listener registration |
| **DOM Manipulation** | `x-teleport`, `x-transition` | Element positioning and animations |
| **Content Rendering** | `x-text`, `x-html` | Dynamic content insertion |
| **Element References** | `x-ref`, `x-id` | DOM element access and identification |

## Foundation Directive: x-data

- `x-data` directive establishes component scope
- Other directives won't work without it as a parent/sibling.

## Data Binding Directives

### x-bind: Attribute Binding
- `x-bind` directive binds JavaScript expressions to HTML attributes.
- Supports both standard attributes and special handling for `class` and `style` attributes.

#### Syntax:
- Full syntax: `x-bind:attribute="expression"`
- Shorthand: `:attribute="expression"`
- Object binding: `x-bind="{ attribute: expression }"`

### x-model: Two-Way Data Binding

The `x-model` directive creates bidirectional data binding between form inputs and component data. It automatically synchronizes input values with data properties and vice versa.

#### Supported Input Types:
- Text inputs (`<input type="text">`, `<textarea>`)
- Checkboxes (`<input type="checkbox">`)
- Radio buttons (`<input type="radio">`)
- Select elements (`<select>`)
- Range inputs (`<input type="range">`)

#### Modifiers:
- `.boolean` - Parse as boolean
- `.debounce` - Debounce updates
- `.fill`: Initialize with element's current value if data is empty
- `.lazy` - Update on blur instead of input
- `.number` - Parse as number
- `.parent`: Use parent element as scope target
- `.throttle` - Throttle updates
- `.trim`: Trim whitespace from string values
- `.unintrusive`: Don't update value if element is focused

## Control Flow Directives

### x-for: List Rendering

The `x-for` directive renders lists by iterating over arrays or objects. It must be declared on `<template>` elements with a single root child.

#### Syntax:
- Array iteration: `x-for="item in items"`
- Index access: `x-for="(item, index) in items"`
- Object iteration: `x-for="(value, key) in object"`
- Range iteration: `x-for="i in 10"`

#### Key Requirement
- Use `:key="unique_identifier"` for dynamic lists to ensure proper DOM reconciliation.

#### Advanced Usage

The directive supports several advanced patterns as demonstrated in the test suite:

| Pattern | Example | Description |
|---|---|---|
| Numeric ranges | `x-for="i in 10"` | Iterates from 1 to 10 |
| Array destructuring | `x-for="[id, name] in items"` | Destructures array items |
| Object destructuring | `x-for="({key, value}) in items"` | Destructures object properties |
| Keying | `x-for="item in items" :key="item.id"` | Performance optimization |
| Nested loops | `x-for="outer in items"` + `x-for="inner in outer.items"` | Multi-level iteration |


### x-if: Conditional Rendering

The `x-if` directive conditionally adds or removes elements from the DOM based on expression evaluation. Unlike `x-show`, it completely removes elements rather than hiding them.

#### Requirements:
- Must be declared on `<template>` elements
- Template must contain exactly one root element
- Does not support `x-transition`

### x-show: Element Visibility

- `x-show` directive controls element visibility using CSS `display` property.
- Supports smooth transitions via `x-transition` integration.

## Event Handling

### x-on: Event Listeners

The `x-on` directive registers event listeners on elements. It supports event modifiers for common patterns like click outside, key filtering, and event prevention.

#### Syntax:
- Full syntax: `x-on:event="expression"`
- Shorthand: `@event="expression"`

#### Action Modifiers
- `.prevent` - Prevent default behavior
- `.stop` - Stop event propagation
- `.self` - Only trigger if event target is the element itself

#### Target Modifiers
- `.outside` - Listen for clicks outside element
- `.away` - Alias for `.outside`
- `.debounce` - Debounce event handling
- `.window` - Listen on window object
- `.document` - Listen on document object

#### Execution Modifiers
- `.once` - Execute only once
- `.passive` - Sets `passive: true` in the listener options
- `.capture` - Triggers in the capturing phase instead of bubble

#### Timing Modifiers
- `.debounce` - Delays execution until after a pause in events
- `.throttle` - Limits execution to once per specified interval
- Both modifiers accept a custom time in milliseconds (e.g., `.debounce.500ms`). Default: 250ms.

#### Event Name Modifiers
- `.camel` - Converts kebab-case event names to camelCase
- `.dot` - Converts dashes to dots in event names

#### Keyboard Event Handling
Special modifiers for `keydown` and `keyup` events
- Valid key names exposed via `KeyboardEvent.key` converted to kebab-case.
- `.enter`
- `.space`
- `.escape`
- `.up`, `.down`, `.left`, `.right`
- `.tab`
- `.shift`
- `.ctrl`
- `.alt`
- `.meta/.cmd`

```html
<input type="text" @keyup.cmd.g="submitForm()">
```

#### Mouse Event Modifiers
Special modifiers for events containing `'contextmenu'`, `'click'`, or `'mouse'`
- `.shift`
- `.ctrl`
- `.alt`
- `.meta`
- `.cmd`

```html
<button @click.shift="addToSelection()">Item</button>
```

## Custom Events
Event listeners can respond to any DOM event, including custom events:
```html
<div x-data @custom-event="alert('Custom event fired!')">
    <button @click="$dispatch('custom-event')">Fire Custom Event</button>
</div>
```
- If your custom event has camelCase or dots in its name, use the appropriate modifiers:
```html
<div @my-custom-event.camel="..."><!-- Listens for 'myCustomEvent' --></div>
<div @custom-event-name.dot="..."><!-- Listens for 'custom.event.name' --></div>
```

## Content Rendering Directives

### x-text: Text Content

- `x-text` directive sets the text content of elements to JavaScript expression results.
- Automatically escapes HTML for security.

### x-html: HTML Content

- `x-html` directive sets the innerHTML of elements to JavaScript expression results.
- Unlike `x-text`, it renders HTML markup.

## Element Reference Directives

### x-ref: Element References

- The `x-ref` directive creates named references to DOM elements accessible via the `$refs` magic property inside Alpine component source code and directives.
- Provides a declarative alternative to `getElementById` and `querySelector`.

#### Usage:
```html
<input x-ref="username" type="text">
<button @click="$refs.username.focus()">Focus Input</button>
```

### x-id: ID Scoping

- `x-id` directive creates scoped ID generation for form elements and accessibility features.
- Works with the `$id()` magic property to generate unique IDs.

## DOM Manipulation Directives

### x-transition: Element Transitions

- `x-transition` directive provides smooth transitions for elements shown/hidden with `x-show`.
- Offers both helper syntax and CSS class-based control.

#### Helper Syntax:
- `x-transition` - Default fade and scale
- `x-transition.opacity` - Opacity only
- `x-transition.scale` - Scale only
- `x-transition.duration.500ms` - Custom duration

#### CSS Class Syntax:
- `x-transition:enter` - Entering transition classes
- `x-transition:leave` - Leaving transition classes
- `x-transition:enter-start/end` - Entering state classes
- `x-transition:leave-start/end` - Leaving state classes

### Teleportation
- `x-teleport` directive moves the content of a `<template>` element to a target location specified by a CSS selector.
- Teleported content maintains its original Alpine scope and reactivity while being physically relocated in the DOM.

#### Placement Modifiers
The directive supports three placement modes controlled by modifiers:
- Default - Appends to target's children
- `.prepend` - Inserts before target
- `.append` - Inserts after target

#### Usage Patterns
The most common pattern moves content to the document body to escape parent container constraints.
```html
<template x-teleport="body">
    <div x-show="open">Modal content</div>
</template>
```

- Supports nested teleportation scenarios where teleported content can contain its own teleport directives
- This pattern is particularly useful for modal dialogs that need to spawn additional modals.
```html
<template x-teleport="body">
    <div x-show="outerModal">
        <template x-teleport="body">
            <div x-show="innerModal">Nested modal</div>
        </template>
    </div>
</template>
```

## Plugins

### Focus Plugin
- `x-trap="expression"` to trap focus within an element based on a boolean expression.

#### Modifiers
- `.inert` modifier to x-trap to apply aria-hidden="true" to other page elements.
- `.noscroll` modifier to x-trap to disable page scrolling when focus is trapped.
- `.noreturn` modifier to x-trap to prevent focus from returning to the previously focused element.
- `.noautofocus` modifier to x-trap to disable automatic focusing of the first element when trapped.

#### Methods
Use the `$focus` object to programmatically manage focus:
- `$focus.focus(el)` to programmatically focus an element.
- `$focus.focusable(el)` to check if an element is focusable.
- `$focus.focusables()` to get all focusable elements within the current scope.
- `$focus.focused()` to get the currently focused element.
- `$focus.lastFocused()` to get the last focused element.
- `$focus.within(el)` to scope `$focus` operations to a specific element.
- `$focus.first()` to focus the first focusable element in the scope.
- `$focus.last()` to focus the last focusable element in the scope.
- `$focus.next()` to focus the next focusable element.
- `$focus.previous()` to focus the previous focusable element.
- `$focus.noscroll()` to prevent scrolling when focusing.
- `$focus.wrap()` to enable focus wrapping (e.g., from last to first).

### Intersection Observer Plugin`
`x-intersect` directive on an element to execute a JavaScript expression when it enters the viewport. It is a wrapper for the `IntersectionObserver` API.

#### Directives
- `x-intersect:enter="expression"` - Run expression when the element enters the viewport (alias for `x-intersect`).
- `x-intersect:leave="expression"` - Run expression when the element exits the viewport.

#### Modifiers
- `.once` run the expression only the first time the element intersects.
- `.half` trigger the expression when 50% of the element is visible.
- `.full` trigger the expression when 99% of the element is visible.
- `.threshold.[value]` custom visibility percentage (e.g., `.threshold.75` for 75%).
- `.margin.[value]` modifier to adjust the viewport boundary for intersection checks (e.g., `.margin.100px`, `.margin.10%`, `.margin.50px.25px`).

### Collapse Plugin
- `x-collapse` directive to smoothly expand and collapse an element vertically.
- Must be used on an element that also has an `x-show` directive.
- Animates the element's height when its visibility is toggled by `x-show`.

#### Modifiers
- `.duration` - Transition duration (e.g., `x-collapse.duration.500ms`).
- `.min` - Minimum height for the collapsed state instead of hiding it completely (e.g., `x-collapse.min.50px`).

### Anchor Plugin
- `x-anchor` directive to anchor an element's position relative to another element.
  - By ref: `x-anchor="$refs.button"`.
  - By selector: `x-anchor="document.getElementById('your-id')"`.
- By default, `x-anchor` sets `position: absolute` and calculates `top` and `left` values.
- The plugin automatically adjusts the position if there is not enough space on the page.

#### Modifiers
- Bottom: `.bottom`, `.bottom-start`, `.bottom-end`
- Top: `.top`, `.top-start`, `.top-end`
- Left: `.left`, `.left-start`, `.left-end`
- Right: `.right`, `.right-start`, `.right-end`
- `.offset.[value]` - offset to the anchored element.
- `.no-style` - disable automatic styling by the plugin.
  - Access coordinates via the `$anchor` magic property (e.g., `$anchor.x`, `$anchor.y`).

### Async Alpine Plugin

#### Directives
- `x-load="strategy"` directive to designate an Alpine component for asynchronous loading, where `strategy` can be one of:
  - `eager` - Immediately when Alpine initializes. (Default if strategy is not specified)
  - `visible` - When the element enters the viewport.
    - Margin can be passed to load when the component is near the viewport (e.g., `visible (100px)`).
  - `media (query)` - Based on a CSS media query. (`x-load="media (max-width: 768px)"`)
  - `event (name)` - Load in response to the specified JavaScript event on the window object.
  - `idle` - When the browser is idle
    - If browser doesn't support `requestIdleCallback`, it loads 200ms after page load.
- Strategies can be combined using `&&` (AND), `||` (OR), and parentheses for complex conditions.
- `x-load-src` - URL o the component's JavaScript file.
  - Ensure the component file uses an `export default` for the component function.
  - Example: `x-load="visible && (event || media (min-width: 1024px))"`.

## Alpine UI Components

### Dialog (Modal)
- Modal dialog component with built-in accessibility features.

#### Directives
- `x-dialog` on the root modal element.
  - `x-model` to bind the open/closed state.
  - `static` attribute to disable internal state management.
  - `:initial-focus` passing it a reference on what element to focus when the modal opens (i.e.: default button).
- `x-dialog:overlay` on the background overlay element. Clicking it closes the modal.
- `x-dialog:panel` on the main content panel of the modal.
- `x-dialog:title` `x-dialog:description` on heading and paragraph elements for accessibility.

#### Methods
- `$dialog` magic property available within the `x-dialog` scope.
- `$dialog.close()` to close the modal programmatically.
- `$dialog.isOpen` is a read-only boolean property for the modal's state.
- Focus is automatically trapped within the modal when it is open.

#### Example
```html
<div x-data="{ open: false }">
  <button x-on:click="open = true">Open Modal</button>

  <div x-dialog x-model="open">
    <div x-dialog:overlay></div>

    <div x-dialog:panel>
      <h2 x-dialog:title>Some modal</h2>

      <button x-on:click="$dialog.close()">Close</button>
    </div>
  </div>
</div>
```

### Popover (Dropdown)
- Enables building popover and dropdown menus.
- Handles accessibility and keyboard navigation automatically.

#### Directives
- `x-popover`: The main directive for the popover component wrapper.
- `x-popover[x-model]`: Controls the open/closed state of the popover.
- `x-popover:button`: The element that toggles the popover panel.
- `x-popover:panel`: The popover's visible content panel.
- `x-popover:panel[focus]`: Focuses the first element on open.
- `x-popover:panel[static]`: Renders the panel statically for external visibility control.
- `x-popover:overlay`: An optional element for a background overlay.
- `x-popover:group`: Groups multiple popovers to coordinate their behavior.

#### Magics
- `$popover.isOpen`: Returns true if the popover is open.
- `$popover.open()`: Opens the popover.
- `$popover.close()`: Closes the popover.

#### Example
```html
<div x-popover>
  <button x-popover:button>Company</button>

  <div x-popover:overlay></div>

  <ul x-popover:panel>
    <a href="#about">About Us</a>
    <a href="#team">Team</a>
  </ul>
</div>
```

### Tabs
- Fully accessible tabbed interface.
- Manages the state between a list of tabs and their corresponding content panels.

#### Directives
- `x-tabs`: Main directive for the tabs component wrapper.
- `x-tabs[default-index]`: Sets the initially selected tab by its index.
- `x-tabs[x-model]`: Two-way binds the selected tab index to a data property.
- `x-tabs[manual]`: Requires `Enter` or `Space` to activate a tab, allowing arrow key navigation without immediate selection.
- `x-tabs:list`: The container for the tab buttons.
- `x-tabs:tab`: An individual tab button.
- `x-tabs:tab[disabled]`: Disables a tab, making it unselectable.
- `x-tabs:panels`: The container for the tab content panels.
- `x-tabs:panel`: An individual tab content panel.

#### Magics
- `$tab.isSelected`: Returns `true` if the tab is currently selected.
- `$tab.isDisabled`: Returns `true` if the tab is disabled.
- `$panel.isSelected`: Returns `true` if the panel is currently selected.

#### Example
```html
<div x-data="{ selectedTab: 1 }">
  <button @click="selectedTab = (selectedTab + 1) % 3">Next Tab</button>

  <!-- The main tabs component, controlled by the 'selectedTab' data -->
  <!-- It will start with the second tab (index 1) selected -->
  <div x-tabs x-model="selectedTab" default-index="1">

    <!-- The list of tab buttons -->
    <div x-tabs:list>
      <!-- A standard tab button, its class changes when selected -->
      <button x-tabs:tab">Tab 1</button>

      <!-- A second tab button -->
      <button x-tabs:tab">Tab 2</button>

      <!-- A disabled tab button, its class changes when disabled -->
      <button x-tabs:tab disabled>Tab 3</button>
    </div>

    <!-- The container for the content panels -->
    <div x-tabs:panels>
      <!-- The content for the first tab -->
      <div x-tabs:panel>Content for Tab 1</div>

      <!-- The content for the second tab -->
      <div x-tabs:panel>Content for Tab 2</div>

      <!-- The content for the third tab -->
      <div x-tabs:panel>Content for Tab 3</div>
    </div>
  </div>
</div>
```

### Switch (Toggle)
- Creates a boolean switch or toggle button.
- Handles state, accessibility, and form integration.

#### Directives
- `x-switch:group`: The main wrapper for the switch component, including its label and button.
- `x-switch`: The switch's interactive button element.
- `x-switch[x-model]`: Two-way binds the switch's on/off state (true/false) to a data property.
- `x-switch[default-checked]`: Sets the initial state to "on" when the component loads.
- `x-switch[name]`: Creates a hidden input for HTML form submission.
- `x-switch[value]`: Sets the value of the hidden input when the switch is "on" (defaults to "on").
- `x-switch:label`: The label for the switch, clicking it toggles the switch.
- `x-switch:description`: An optional element for a longer description.

#### Magics
- `$switch.isChecked`: Returns `true` if the switch is currently in the "on" state.

#### Example
```html
<form>
  <!-- The main group for the switch component -->
  <div
    x-data="{ notifications: true }"
    x-switch:group
  >
    <!-- The label, clicking this will toggle the switch -->
    <label x-switch:label>Enable Notifications</label>

    <!-- The switch button, bound to the 'notifications' data property -->
    <!-- This will also create a hidden input with name="enable_notifications" and value="yes" -->
    <button
      x-switch
      x-model="notifications"
      name="enable_notifications"
      value="yes"
      class="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-200 checked:bg-blue-600"
    >
      <!-- The inner knob, its position is updated based on the switch state -->
      <span
        class="inline-block h-4 w-4 transform rounded-full bg-white transition translate-x-1 checked:translate-x-6"
      ></span>
    </button>
  </div>

  <button type="submit">Submit</button>
</form>
```

### Radio

-   Enables custom-styled radio button groups.
-   Manages state, accessibility, and keyboard navigation for a set of options where only one can be selected.

#### Directives

-   `x-radio`: The main directive for the radio group wrapper.
-   `x-radio[x-model]`: Binds the selected option's value to a data property.
-   `x-radio[name]`: Creates a hidden input for form submission.
-   `x-radio[default-value]`: Sets the initial checked option when not using `x-model`.
-   `x-radio[disabled]`: Disables the entire radio group.
-   `x-radio:option`: An individual radio button option.
-   `x-radio:option[value]`: The value associated with the option. Can be a string, number, or object.
-   `x-radio:option[disabled]`: Disables a single option.
-   `x-radio:label`: A label for the group or an individual option.
-   `x-radio:description`: A description for the group or an individual option.

#### Magics

-   `$radioOption.isActive`: Returns `true` if the option is active (e.g., focused via keyboard).
-   `$radioOption.isChecked`: Returns `true` if the option is the currently selected one.
-   `$radioOption.isDisabled`: Returns `true` if the option is disabled.

#### Example

```html
<form>
  <!-- The component is initialized with a data model for the selected plan -->
  <div x-data="{ selectedPlan: 'startup' }">

    <!-- The main radio group, bound to 'selectedPlan' and named for form submission -->
    <div x-radio x-model="selectedPlan" name="plan">
      <h3 x-radio:label>Select a Plan</h3>

      <!-- First option -->
      <div
        x-radio:option value="startup"
        class="option data-checked:bg-blue-600 data-checked:text-white"
        :data-checked="$radioOption.isChecked"
      >
        <span x-radio:label>Startup</span>
        <p x-radio:description>A basic plan for getting started.</p>
      </div>

      <!-- Second option (disabled) -->
      <div
        x-radio:option
        value="enterprise"
        disabled
        class="option data-checked:bg-blue-600 data-checked:text-white"
        :data-checked="$radioOption.isChecked"
      >
        <span x-radio:label>Enterprise</span>
        <p x-radio:description>Contact us for a custom quote.</p>
      </div>
    </div>
  </div>
  <button type="submit">Submit</button>
</form>
```

### Menu (Dropdown)
- Creates accessible dropdown menus.
- Handles keyboard navigation, focus management, and state toggling.

## Directives
- `x-menu`: The main directive for the menu component wrapper.
- `x-menu[x-model]`: Binds the open/closed state to an external data property.
- `x-menu:button`: The button that opens and closes the menu.
- `x-menu:items`: The container for the list of menu items; this is the element that is shown and hidden.
- `x-menu:item`: An individual, focusable item within the menu. Can be a `button`, `a`, or any focusable element.
- `x-menu:item[disabled]`: Disables a menu item, making it non-interactive and skipped during keyboard navigation.

## Magics
- `$menuItem.isActive`: `true` if the menu item is currently active (focused via keyboard).
- `$menuItem.isDisabled`: `true` if the menu item is disabled.

#### Example
```html
<div x-data="{ isOpen: false }">
  <!-- The main menu component, externally controlled by the 'isOpen' property -->
  <div
    x-menu
    x-model="isOpen"
  >

    <!-- The button that toggles the menu's visibility -->
    <button
      x-menu:button
      @click="isOpen = !isOpen"
    >
      <span>Options</span>
    </button>

    <!-- The container for the menu items, with a transition -->
    <div
      x-menu:items
      x-transition
    >
      <!-- A standard menu item link -->
      <a
        href="#edit"
        x-menu:item
        data-is-open="$menuItem.isActive"
        class="data-is-open:bg-blue-500 data-is-open:text-white"
      >
        Edit
      </a>

      <!-- Another menu item, implemented as a button -->
      <button
        href="#edit"
        x-menu:item
        data-is-open="$menuItem.isActive"
        class="data-is-open:bg-blue-500 data-is-open:text-white"
      >
        Duplicate
      </button>

      <!-- A disabled menu item, styled using the magic property -->
      <button
        x-menu:item
        disabled="$menuItem.isDisabled"
        class="disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Share
      </button>
    </div>
  </div>
</div>
```

### Listbox (Select)
- Creates a fully accessible, custom-styled select dropdown.
- Manages state, keyboard navigation, and focus for a list of options.

#### Directives
- `x-listbox`: The main directive for the listbox component wrapper.
- `x-listbox[x-model]`: Binds the selected option's value to a data property.
- `x-listbox[multiple]`: Allows the selection of multiple options.
- `x-listbox[by]`: Specifies a key to compare objects by, instead of by reference.
- `x-listbox[name]`: Creates a hidden input for form submission.
- `x-listbox[default-value]`: Sets the initial selected value when not using `x-model`.
- `x-listbox[horizontal]`: Enables left/right arrow key navigation for horizontal listboxes.
- `x-listbox:button`: The button that toggles the options panel's visibility.
- `x-listbox:options`: The container for the list of options.
- `x-listbox:options[static]`: Prevents the options panel from closing automatically, allowing manual control.
- `x-listbox:option`: An individual, selectable option in the list.
- `x-listbox:option[value]`: The value associated with the option (can be a string, number, or object).
- `x-listbox:option[disabled]`: Disables an option, making it unselectable.
- `x-listbox:label`: An accessible label for the listbox.

#### Magics
- `$listbox.value`: The currently selected value(s).
- `$listbox.isOpen`: Returns `true` if the options panel is visible.
- `$listbox.isDisabled`: Returns `true` if the entire listbox is disabled.
- `$listboxOption.isActive`: Returns `true` if the option is currently active (focused).
- `$listboxOption.isSelected`: Returns `true` if the option is selected.
- `$listboxOption.isDisabled`: Returns `true` if the option is disabled.

#### Example
```html
<div
  x-data="{
    selectedFramework: { id: 2, name: 'Ruby on Rails' },
    frameworks: [
      { id: 1, name: 'Laravel' },
      { id: 2, name: 'Ruby on Rails' },
      { id: 3, name: 'Phoenix' }
    ]
  }"
>
  <!-- The main listbox component, bound to 'selectedFramework', comparing options by 'id' -->
  <div
    x-listbox
    x-model="selectedFramework"
    by="id"
  >
    <span x-listbox:label>Select a Framework</span>

    <!-- The button displays the selected framework's name -->
    <button x-listbox:button>
      <span x-text="selectedFramework ? selectedFramework.name : 'Select one...'"></span>
    </button>

    <!-- The options panel, with a transition -->
    <ul x-listbox:options x-transition>
      <!-- Options are generated from the 'frameworks' array -->
      <template x-for="fw in frameworks" :key="fw.id">
        <li
          x-listbox:option
          :value="fw"
          data-is-active="$listboxOption.isActive"
          data-is-selected="$listboxOption.isSelected"
          class="data-is-active:bg-blue-100 data-is-selected:font-semibold"
        >
          <span x-text="fw.name"></span>
          <!-- Show a checkmark if the option is selected -->
          <span x-show="$listboxOption.isSelected">&check;</span>
        </li>
      </template>
    </ul>
  </div>

  <!-- Display the raw selected value -->
  <p>Selected: <pre x-text="JSON.stringify(selectedFramework)"></pre></p>
</div>
```

### Combobox (Autocomplete)
- Creates a fully-featured, accessible autocomplete or combobox input field.
- Manages filtering, selection, state, keyboard navigation, and focus.

#### Directives
- `x-combobox`: The main directive for the combobox component wrapper.
- `x-combobox[x-model]`: Binds the selected option(s) to a data property.
- `x-combobox[multiple]`: Allows multiple selections.
- `x-combobox[nullable]`: Allows the value to be cleared (unselected).
- `x-combobox[by]`: Specifies a key to compare objects by, instead of by reference.
- `x-combobox[name]`: Creates a hidden input for form submission.
- `x-combobox[default-value]`: Sets the initial selected value when not using `x-model`.
- `x-combobox[disabled]`: Disables the entire component.
- `x-combobox:input`: The text input field used for searching.
- `x-combobox:input[:display-value]`: A function to format the selected object for display in the input.
- `x-combobox:button`: A button to toggle the visibility of the options panel.
- `x-combobox:options`: The container for the list of options.
- `x-combobox:options[static]`: Prevents the options panel from auto-closing, allowing manual control.
- `x-combobox:option`: An individual, selectable option in the list.
- `x-combobox:option[value]`: The value associated with the option.
- `x-combobox:option[disabled]`: Disables an individual option.
- `x-combobox:label`: An accessible label for the combobox.

#### Magics
- `$combobox.value`: The currently selected value(s).
- `$combobox.isOpen`: Returns `true` if the options panel is visible.
- `$combobox.isDisabled`: Returns `true` if the component is disabled.
- `$combobox.activeOption`: The value of the currently active (focused) option.
- `$comboboxOption.isActive`: Returns `true` if the option is currently active.
- `$comboboxOption.isSelected`: Returns `true` if the option is selected.
- `$comboboxOption.isDisabled`: Returns `true` if the option is disabled.

#### Example
```html
<div
  x-data="{
    query: '',
    selected: null,
    people: [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
        { id: 3, name: 'Charlie' },
        { id: 4, name: 'David' }
    ],
    get filteredPeople() {
        return this.query === ''
            ? this.people
            : this.people.filter(p => p.name.toLowerCase().includes(this.query.toLowerCase()))
    }
  }"
>
  <!-- Main combobox component, bound to 'selected', comparing by 'id' -->
  <div x-combobox x-model="selected" by="id">
    <label x-combobox:label>Assignee:</label>

    <div>
      <!-- The input field updates the 'query' on change -->
      <input
        x-combobox:input
        :display-value="person => person?.name"
        @change="query = $event.target.value"
        placeholder="Search people..."
      />
      <!-- The button toggles the options dropdown -->
      <button x-combobox:button>Toggle</button>
    </div>

    <!-- The options panel with a transition -->
    <ul x-combobox:options x-transition>
      <!-- A message to show when the search query returns no results -->
      <template x-if="filteredPeople.length === 0">
        <li class="px-4 py-2 text-sm text-gray-600">No people found.</li>
      </template>

      <!-- Loop through the filtered results to create the options -->
      <template x-for="person in filteredPeople" :key="person.id">
        <li
          x-combobox:option
          :value="person"
          data-is-active="$comboboxOption.isActive"
          data-is-selected="$comboboxOption.isSelected"
          class="data-is-active:bg-blue-100 data-is-selected:font-semibold"
        >
          <span x-text="person.name"></span>
          <!-- Show a checkmark next to the selected option -->
          <span x-show="$comboboxOption.isSelected">&check;</span>
        </li>
      </template>
    </ul>
  </div>

  <!-- Display the currently selected person's name -->
  <p>Selected: <span x-text="selected?.name || 'None'"></span></p>
</div>
```