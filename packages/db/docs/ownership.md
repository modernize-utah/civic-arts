# Who manages each shared-schema entity

One PostgreSQL database, four namespaces, one writer per entity. Other apps may read an entity. They do not write it.

Marketing and the design system manage no entities.

The generated contract in `packages/db` includes the `auth`, `platform`, `portal`, and `timetrack` namespaces. A new database starts from `migrations/app/20261208T2151_init`, planned from an empty database with Prisma 8.0.0-rc.42. It is applied to the local database `postgresql://postgres@127.0.0.1:5438/master_community`. That database started empty. Live Time Track and portal rows were not copied. Admin tenant writes and brand reads go through `@mc/db`: tenant identity and theme in `platform`, the founding membership on `auth.User`, and the default volunteer hourly rate in `timetrack`. Admin directory screens for organizations, people, roles, memberships, permissions, and allowed emails go through `@mc/db` platform models. Portal operation screens go through `@mc/db` portal models, and the platform records those screens already edit, such as venues and reporting periods. Time Track reads and writes through `@mc/db`: the timetrack namespace, plus later `TenantMembership`, `Invitation`, and `HourlyRate` changes, and `Tenant.preferences` and `Tenant.defaultRateType`. Passwords stay with the auth app.

`Tenant.preferences` and `Tenant.defaultRateType` are the remaining Time Track writes on an otherwise admin-owned tenant row. `AuditEvent` is append-only from any app.

```mermaid
flowchart LR
  authApp[auth]
  adminApp[admin]
  portalApp[portal]
  timetrackApp[timetrack]
  authNs[auth namespace]
  platformNs[platform namespace]
  portalNs[portal namespace]
  timetrackNs[timetrack namespace]
  authApp --> authNs
  adminApp --> platformNs
  portalApp --> portalNs
  timetrackApp --> timetrackNs
  timetrackApp -->|"membership, invitation, preferences, default rate type"| platformNs
```

## Auth app

Namespace: `auth`. The auth app is the only writer. `User` is the one global person. The password lives on `Account`.

| Entity | Current table |
| --- | --- |
| User | `user` |
| Session | `session` |
| Account | `account` |
| Verification | `verification` |
| jwks | `jwks` |
| oauthClient | `oauthClient` |
| oauthResource | `oauthResource` |
| oauthClientResource | `oauthClientResource` |
| oauthRefreshToken | `oauthRefreshToken` |
| oauthAccessToken | `oauthAccessToken` |
| oauthConsent | `oauthConsent` |
| oauthClientAssertion | `oauthClientAssertion` |
| RefreshToken | `refresh_token` |
| PasswordResetCode | `password_reset_code` |
| RateLimit | `rate_limit` |

These `oauth*` models are Better Auth. Portal service clients, their OAuth codes and tokens, and webhooks are platform records written by admin.

`ensureTimetrackUser` loads the existing `auth.User` by the session subject, then by email. It does not create a `User` or a `UserProfile`. Membership `userId` is that auth user id.

## Admin app

Namespace: `platform`. Admin is the only app that writes this namespace, except the Time Track exceptions below.

Tenant screens live in the admin app, outside the staff layout. A signed-in person lists, creates, edits, and deletes their own tenants, and uploads the mark and wordmarks. Directory routes stay behind `access.is_admin`.

| Entity | What it writes |
| --- | --- |
| Tenant | Name, slug, public slug, description, website, and logos |
| Theme | Design-system color and font tokens for that tenant |

Creating a tenant also inserts that person's founding `TenantMembership` and the default volunteer `HourlyRate` (35.47). Time Track manages later changes to both.

| Entity | Current table |
| --- | --- |
| Organization | `organizations` |
| OrganizationMembership | `memberships` |
| Role | `roles` |
| Permission | `permissions` |
| RolePermission | `role_permissions` |
| UserProfile | `people`, `person_profiles` |
| PersonContactDetail | `person_contact_details` |
| Contact | `contacts` |
| AllowedEmail | `allowed_emails` |
| ImportBatch | `import_batches` |
| ImportRow | `import_rows` |
| OrgProfile | `org_profiles` |
| OrgProfileHistory | `org_profile_history` |
| OrgDocument | `org_documents` |
| ReportingPeriod | `reporting_periods` |
| Venue | `venues` |
| VenueSetup | `venue_setups` |
| LaunchTick | `launch_ticks` |
| ViewAsSession | `view_as_sessions` |
| ServiceScope | `service_scopes` |
| ServiceClient | `service_clients` |
| ServiceDomain | `service_domains` |
| ServiceRedirectUri | `service_redirect_uris` |
| ServiceClientOrganization | `service_client_organizations` |
| ServiceClientScope | `service_client_scopes` |
| ServiceApiToken | `service_api_tokens` |
| ServiceAuthorizationCode | `oauth_authorization_codes` |
| ServiceAccessToken | `oauth_access_tokens` |
| ServiceRefreshToken | `oauth_refresh_tokens` |
| WebhookSubscription | `webhook_subscriptions` |
| WebhookEvent | `webhook_events` |
| WebhookDelivery | `webhook_deliveries` |

`ImportBatch` and `ImportRow` here are the people and contact imports. Reporting, enrollment, budget, volunteer, and calendar imports stay with portal.

Onboarding and `Position` stay with portal.

Some admin directory screens still call portal operation actions, and some portal operation screens still call directory action modules. Those files stay until the screens that import them move. Each app keeps its own sign-in actions.

## Portal app

Namespace: `portal`. Operations and reporting.

Portal volunteer hours are imported totals. They are separate from Time Track `UserTimeEntry` and `CollectiveTimeEntry`. Portal `Feedback` is separate from Time Track `Feedback`.

### Calendar

`calendar_partners`, `season_events`, `season_event_history`, `season_event_imports`, `season_event_sync`, `calendar_settings`

### Reporting and metrics

`metrics`, `metric_versions`, `report_values`, `report_value_history`, `report_submissions`, `report_submission_events`, `productions`, `program_items`, `program_item_history`, `item_values`, `item_value_history`, `report_goals`, `report_goal_history`

### Enrollment

`enrollment_imports`, `enrollment_counts`, `enrollment_count_history`

### Budgets and finance forms

`budget_lines`, `budget_imports`, `budget_import_lines`, `budget_approvals`, `budget_approval_lines`, `budget_sheet_links`, `finance_form_links`

### Imported volunteer hours

`volunteer_task_categories`, `volunteer_imports`, `volunteer_entries`, `volunteer_current`

### Monthly check-in

`monthly_checkins`, `checkin_answers`, `checkin_answer_history`, `checkin_events`, `report_photos`

### Annual report and board review

`report_years`, `report_questions`, `annual_reports`, `report_answers`, `report_answer_history`, `report_section_approvals`, `annual_report_events`, `report_comments`, `report_comment_history`, `rubric_criteria`, `board_scorecards`, `board_scores`, `board_score_history`, `board_places`, `annual_finals`

### Onboarding and positions

`positions`, `person_positions`, `onboarding_items`, `onboarding_groups`, `onboarding_group_items`, `person_onboarding_groups`, `person_onboarding_items`, `onboarding_completions`

### Reminders

`reminder_settings`, `reminder_ticks`, `reminder_log`, `personal_reminders`

### Feedback, meetings, and the rest

`feedback`, `feedback_replies`, `board_meetings`, `board_agenda_items`, `board_meeting_documents`, `board_minutes_versions`, `board_minutes_votes`, `board_minutes_vote_members`, `board_action_items`, `board_meeting_history`, `releases`, `person_preferences`, `fishbone_boards`, `fishbone_bones`, `fishbone_notes`, `fishbone_color_claims`, `fishbone_saved`

### Helper catalogs

These live in the `app` schema and support the portal screens above.

`app.enrollment_metrics`, `app.item_metrics`, `app.total_metrics`, `app.finance_positions`, `app.settings`

## Time Track app

Namespace: `timetrack`, plus the platform exceptions in this section. The app uses `@mc/db` for those tables. It does not keep a separate Prisma schema or generated client.

Time Track does not create or delete a tenant, and it does not write tenant name, slug, public slug, description, website, logos, or theme. When a tenant has no email templates, Time Track inserts the defaults the first time that tenant is opened.

| Entity | Namespace |
| --- | --- |
| Tag | timetrack |
| TaskCategory | timetrack |
| Project | timetrack |
| ProjectEditor | timetrack |
| UserTimeEntry | timetrack |
| UserTimeEntryTag | timetrack |
| CollectiveTimeEntry | timetrack |
| CollectiveTimeEntryTag | timetrack |
| HourlyRate | timetrack |
| Feedback | timetrack |
| FeedbackAction | timetrack |
| TenantApiKey | timetrack |
| PlatformApiKey | timetrack |
| MemberConnection | timetrack |
| Report | timetrack |
| EmailTemplate | timetrack |
| ReportTemplate | timetrack |
| Guest | timetrack |
| AccessRequest | timetrack |
| VolunteerNeed | timetrack |
| VolunteerSignup | timetrack |
| Invitation | platform |
| TenantMembership | platform |

`HourlyRate` includes later rate changes, including the default volunteer rate. Admin inserts that default row when it creates the tenant.

`TenantMembership` includes later membership changes. Admin inserts the founding row when it creates the tenant.

`Invitation` changes stay with Time Track.

Time Track also writes `Tenant.preferences` and `Tenant.defaultRateType`. When it grants a permission the catalog does not have yet, it inserts that `Permission` key.

## AuditEvent

Namespace: `platform`. Current table: `audit_events`.

Any app that changes a record appends the audit row for that change. No single app owns the table as a screen.
