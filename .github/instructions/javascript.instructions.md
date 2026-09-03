---
description: Javascript development rules for this project
applyTo: "theme/base/src/**/*.js"
---

## General Principles

- Default to using Alpine.js as the framework.
- Don't introduce new frameworks.
- Use the fewest external dependencies possible.
- Use native browser features over JS ("popover", "details")
- Never use "var"
- Use "const" over "let" - avoid mutation
- Use "for (const thing of things)" over "things.forEach()"
- Add new lines before blocks with "{" and "}"

## File Structure

- Files at the root of `entrypoints` are loaded directly in Liquid.
- Files in `lib` are common dependencies imported by other files.

## Modules

- Use the module pattern to avoid global scope pollution

## Asynchronous Code

- Use "async/await" syntax
- Use "await" over chaining ".then()"

## Web Components

- Do not create web components

## Early Returns

- Use early returns over nested conditionals

## Optional Chaining

Multiple optional chains require early returns. Single chains are acceptable.

```
// Multiple chains - use early return
const button = this.querySelector('ref="button"');
if (!button) return;
button.enable();
button.textContent = 'Add to cart';

// Single chain is fine
const button = this.querySelector('ref="button"');
button?.enable();
```

## Simplification

### Ternaries

- Use ternaries for simple if/else blocks:
  `simpleCondition ? this.doAThing() : this.doAnotherThing();`

### One Liners

- Write simple conditional returns on one line:
  `if (simpleCondition) return;`

### Returning Boolean

- Return boolean comparisons directly:
  `return simpleCondition;`

## Alpine

- Define all Alpine components as external Javascript files
- Use the following boilerplate for components:
```javascript
import { getLogger, loggerForModule } from '~/lib/log';

// Optional. No need to do this, unless you have singleton
// logic outside of the component instance.
const log = loggerForModule(import.meta);
log.debug('Optionally log module-scoped messages here.');

// Alpine Component Instance
export default function sample({
  open = false,
}) {
  const log = getLogger(this.$id('sample'));

  return {
    /**
     * State
     * (i.e.: `data()` in Vue)
     */
    open,
    /**
     * Getters & Setters
     * (i.e.: Computed Properties in Vue)
     */

    /**
     * Lifecycle Methods
     * (i.e.: `mounted()`, `unmounted()`, etc. in Vue)
     */
    init() {
      log.debug('init');
    },
    destroy() {
      log.debug('destroy');
    },
    /**
     * Instance Methods
     */

    /**
     * Directives
     */
    directives: {
      self: {},
    },
  };
}
```
