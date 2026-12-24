import { brandForCookie } from "@mc/brand/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { PortalFrame } from "@/components/PortalFrame";
import { QueryProvider } from "@/components/QueryProvider";
import { SIDEBAR_COOKIE } from "@/lib/nav";
import { CommentTool } from "@/components/CommentTool";
import { TableCardLabels } from "@mc/portal-core/components/TableCardLabels";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { type UNRESOLVED_STATUSES, type FeedbackCounts } from "@/lib/feedback-count";
import { meetingAccess } from "@/lib/meetings/data";
import { calendarSettings } from "@/lib/calendar/data";
import { seesFinanceForms } from "@/lib/finance/forms";
import { photoUrls, profileCards } from "@mc/portal-core/profiles";

// Signed-in pages. proxy.ts has already checked sign-in and access; this is a second check.
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const access = await getAccess();
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "collapsed";
  if (!access || (!access.is_admin && access.memberships.length === 0)) redirect("/access-ended");
  // Task 5.1 criterion 27: "Board meetings" in the menu for board seat holders, managers, and administrators.
  const [meetings, calendar, financeForms] = await Promise.all([meetingAccess(), calendarSettings(), seesFinanceForms()]);
  // Administrators only: unresolved feedback directed to them, counted under the same database rules as the
  // Feedback page. Other roles never get the number (docs/tasks/task-feedback-count-criteria.md).
  // Counted per status for the tooltip (two head-only counts; no rows are sent).
  const feedbackCounts: FeedbackCounts = { new: 0, inReview: 0 };
  if (access.is_admin) {
    const countOf = async (status: (typeof UNRESOLVED_STATUSES)[number]) =>
      (
        await getDb()
          .orm.portal.PortalFeedback.where((row) => and(row.directedTo.eq("admin"), row.status.eq(status)))
          .all()
      ).length;
    [feedbackCounts.new, feedbackCounts.inReview] = await Promise.all([countOf("new"), countOf("in_review")]);
  }

  const brand = await brandForCookie("portal");
  const cards = access.person_id ? await profileCards(access.person_id).catch(() => []) : [];
  const photoPath = cards[0]?.photo_path;
  const photoUrl = photoPath ? (await photoUrls([photoPath]))[photoPath] : undefined;
  return (
    <QueryProvider>
    <PortalFrame
      wordmarkUrl={brand.wordmark}
      markUrl={brand.mark}
      tenants={brand.tenants}
      selectedId={brand.selectedId}
      personName={access.display_name}
      personId={access.person_id}
      photoUrl={photoUrl}
      tenantName={brand.tenantName}
      parentWebsiteLink={brand.parentWebsiteLink}
      showOnboarding={Boolean(access.sees_onboarding)}
      showAdmin={access.is_admin}
      showReports={Boolean(access.sees_reports)}
      showFinance={Boolean(access.sees_finance)}
      showSummary={Boolean(access.sees_reports || access.sees_combined)}
      showCheckins={Boolean(access.sees_checkins)}
      showAnnual={Boolean(access.sees_annual)}
      showStaffReview={Boolean(access.sees_staff_review)}
      showBoard={Boolean(access.sees_board)}
      showMeetings={meetings.reads}
      showCalendar={Boolean(calendar)}
      showFinanceForms={financeForms}
      initialCollapsed={collapsed}
      feedbackCounts={feedbackCounts}
      viewing={access.viewing}
    >
      {children}
      <CommentTool />
      <TableCardLabels />
    </PortalFrame>
    </QueryProvider>
  );
}
