# Add and remove teammates

Finish the teammate controls on the existing board. The layout is already started; the behavior in [app.js](app.js) is not connected yet.

## Already in place

- [index.html](index.html) has an **Add teammate** button (`#add-member`) above the member cards. It does not yet use the `add-member` class, so the prepared styles do not apply.
- [styles.css](styles.css) already styles `.members-bar`, `.add-member`, `.member-remove`, and a flexible member grid.
- [app.js](app.js) already reads `#add-member`, defines `MEMBER_COLORS`, and declares `focusMemberId`. None of those are used. Removing a person is not possible.

## Behavior

- **Add teammate** creates one person named **New teammate**, gives them the next color from `MEMBER_COLORS`, saves the board, and focuses the name field so it can be renamed immediately. The new person shows up in the assign menu.
- Each card gets a remove button. Their tasks move to the first remaining teammate, so work is not deleted with the person. If that person was the active filter, the filter clears.
- The last remaining teammate cannot be removed. The remove button stays visible and disabled.

## Changes

- [index.html](index.html): add `class="add-member"` to the existing button.
- [app.js](app.js): handle the add click, draw a remove button on each card, reassign that person’s tasks, and focus the new name after render.
- [styles.css](styles.css): no new rules unless the member bar wraps badly on a narrow screen.

## Check

In the browser: add a teammate, rename them, assign them a task, remove them and confirm the task moved, confirm the last person cannot be removed, then reload and confirm the list is still there.
