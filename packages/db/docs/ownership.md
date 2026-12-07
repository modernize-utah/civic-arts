# Who manages each shared-schema entity

One PostgreSQL database, four namespaces, one writer per entity. Other apps may read an entity. They do not write it.

Marketing and the design system manage no entities.

The contract in `packages/db` currently emits only the `auth` namespace. Platform, Voluntime, and portal entities below are the intended shared schema. They still live in each app's own schema until those namespaces are added.

Portal and admin still contain copied action files for some of the same screens. This document follows the nav split: admin for directory and configuration, portal for operations.

```mermaid
flowchart LR
  authApp[auth]
  tenantApp[tenant]
  adminApp[admin]
  portalApp[portal]
  voluntimeApp[voluntime]
  authNs[auth namespace]
  platformNs[platform namespace]
  portalNs[portal namespace]
  voluntimeNs[voluntime namespace]
  authApp --> authNs
  tenantApp --> platformNs
  adminApp --> platformNs
  portalApp --> portalNs
  voluntimeApp --> voluntimeNs
```

`AuditEvent` is the exception to a single screen. It is one platform table. Each app appends a row for a change it makes.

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

## Tenant app

Namespace: `platform`. The tenant app writes branding.

| Entity | What it writes |
| --- | --- |
| Tenant | Name, slug, description, website, and logos |
| Theme | Design-system color and font tokens for that tenant |

Creating a tenant also inserts that person's founding `TenantMembership` and the default `HourlyRate`. Voluntime manages both of those afterward.

The tenant app currently creates a local `User` and `UserProfile` so it can run before the databases are unified. In this schema, `User` stays with the auth app and `UserProfile` stays with admin.

## Admin app

Namespace: `platform`. Directory and configuration that moved to the admin nav.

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

## Portal app

Namespace: `portal`. Operations and reporting.

Portal volunteer hours are imported totals. They are separate from Voluntime `UserTimeEntry` and `CollectiveTimeEntry`. Portal `Feedback` is separate from Voluntime `Feedback`.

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

## Voluntime app

Namespace: `voluntime`, plus two platform entities Voluntime keeps writing.

| Entity | Namespace |
| --- | --- |
| Tag | voluntime |
| TaskCategory | voluntime |
| Project | voluntime |
| ProjectEditor | voluntime |
| UserTimeEntry | voluntime |
| UserTimeEntryTag | voluntime |
| CollectiveTimeEntry | voluntime |
| CollectiveTimeEntryTag | voluntime |
| HourlyRate | voluntime |
| Feedback | voluntime |
| FeedbackAction | voluntime |
| TenantApiKey | voluntime |
| PlatformApiKey | voluntime |
| MemberConnection | voluntime |
| Report | voluntime |
| EmailTemplate | voluntime |
| ReportTemplate | voluntime |
| Guest | voluntime |
| AccessRequest | voluntime |
| VolunteerNeed | voluntime |
| VolunteerSignup | voluntime |
| Invitation | platform |
| TenantMembership | platform |

`HourlyRate` includes the default rate the tenant app inserts when it creates a tenant. Later rate changes belong to Voluntime.

`TenantMembership` includes the founding row the tenant app inserts. Later membership changes belong to Voluntime.

## AuditEvent

Namespace: `platform`. Current table: `audit_events`.

Any app that changes a record appends the audit row for that change. No single app owns the table as a screen.
