-- Closes a gap in the last-administrator rule (Task 5, criterion 5). Removing the system.admin
-- permission from a role was already refused when it would leave no lasting administrator, but
-- changing that permission row in place (for example to people.read) was not checked.
-- The existing guard already handles role_permissions rows; it only needed to run on updates too.

create trigger role_permissions_last_admin_upd after update on public.role_permissions
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
