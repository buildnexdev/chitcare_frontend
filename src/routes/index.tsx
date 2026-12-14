/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 10/12/2026
 * @description This file contains the routes for the application.
 * 
*/
import { Navigate, Route, Routes } from 'react-router-dom';
import { menuLeaves } from '../constants/appMenu';
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';
import LoginPage from '../modules/auth/LoginPage';
import ProfilePage from '../modules/auth/ProfilePage';
import SupportTicketsPage from '../modules/support/SupportTicketsPage';
import NewTicketPage from '../modules/support/NewTicketPage';
import TicketDetailPage from '../modules/support/TicketDetailPage';
import ModulePage from '../modules/common/ModulePage';
import OverviewDashboardPage from '../modules/dashboard/overview/OverviewDashboardPage';
import MemberPage from '../modules/members/MemberPage';
import AddMemberPage from '../modules/members/addMember/AddMemberPage';
import EditMemberPage from '../modules/members/editMember/EditMemberPage';
import ViewMemberPage from '../modules/members/viewMember/ViewMemberPage';
import AddEnrollmentPage from '../modules/enrollment/addEnrollment/AddEnrollmentPage';
import EditEnrollmentPage from '../modules/enrollment/editEnrollment/EditEnrollmentPage';
import ViewEnrollmentPage from '../modules/enrollment/viewEnrollment/ViewEnrollmentPage';
import EnrollmentListPage from '../modules/enrollment/EnrollmentListPage';
import AddSelfChitPage from '../modules/self-chit/addSelfChit/AddSelfChitPage';
import EditSelfChitPage from '../modules/self-chit/editSelfChit/EditSelfChitPage';
import ViewSelfChitPage from '../modules/self-chit/viewSelfChit/ViewSelfChitPage';
import SelfChitListPage from '../modules/self-chit/SelfChitListPage';
import StaffPage from '../modules/masters/StaffPage';
import EmployeeRegisterPage from '../modules/hr/employee/EmployeeRegisterPage';
import EmployeeHrProfilePage from '../modules/hr/employee/EmployeeHrProfilePage';
import AttendanceEntryPage from '../modules/hr/attendance/AttendanceEntryPage';
import AttendanceListPage from '../modules/hr/attendance/AttendanceListPage';
import AttendanceSummaryPage from '../modules/hr/attendance/AttendanceSummaryPage';
import LeaveTypeEntryPage from '../modules/hr/leave/LeaveTypeEntryPage';
import LeaveTypeListPage from '../modules/hr/leave/LeaveTypeListPage';
import LeaveApplicationPage from '../modules/hr/leave/LeaveApplicationPage';
import LeaveApplicationListPage from '../modules/hr/leave/LeaveApplicationListPage';
import LeaveApprovalPage from '../modules/hr/leave/LeaveApprovalPage';
import LeaveRegisterPage from '../modules/hr/leave/LeaveRegisterPage';
import SalaryStructurePage from '../modules/hr/payroll/SalaryStructurePage';
import SalaryStructureListPage from '../modules/hr/payroll/SalaryStructureListPage';
import SalaryProcessingPage from '../modules/hr/payroll/SalaryProcessingPage';
import SalaryProcessingListPage from '../modules/hr/payroll/SalaryProcessingListPage';
import SalaryPaymentPage from '../modules/hr/payroll/SalaryPaymentPage';
import SalaryPaymentListPage from '../modules/hr/payroll/SalaryPaymentListPage';
import PayslipPage from '../modules/hr/payroll/PayslipPage';
import EmployeeReportPage from '../modules/hr/reports/EmployeeReportPage';
import AttendanceReportPage from '../modules/hr/reports/AttendanceReportPage';
import LeaveReportPage from '../modules/hr/reports/LeaveReportPage';
import SalaryReportPage from '../modules/hr/reports/SalaryReportPage';
import AddStaffPage from '../modules/staff/addStaff/AddStaffPage';
import EditStaffPage from '../modules/staff/editStaff/EditStaffPage';
import ViewStaffPage from '../modules/staff/viewStaff/ViewStaffPage';
import BranchPage from '../modules/organization/branch/BranchPage';
import AddBranchPage from '../modules/organization/branch/addBranch/AddBranchPage';
import EditBranchPage from '../modules/organization/branch/editBranch/EditBranchPage';
import ViewBranchPage from '../modules/organization/branch/viewBranch/ViewBranchPage';
import DepartmentPage from '../modules/organization/department/DepartmentPage';
import AddDepartmentPage from '../modules/organization/department/addDepartment/AddDepartmentPage';
import DesignationPage from '../modules/organization/designation/DesignationPage';
import AddDesignationPage from '../modules/organization/designation/addDesignation/AddDesignationPage';
import AreaPage from '../modules/organization/area/AreaPage';
import AddAreaPage from '../modules/organization/area/addArea/AddAreaPage';
import RoutePage from '../modules/organization/route/RoutePage';
import AddRoutePage from '../modules/organization/route/addRoute/AddRoutePage';
import BranchSettingsPage from '../modules/organization/branchSettings/BranchSettingsPage';
import ChitGroupPage from '../modules/chit-groups/ChitGroupPage';
import AddChitGroupPage from '../modules/chit-groups/addChitGroup/AddChitGroupPage';
import EditChitGroupPage from '../modules/chit-groups/editChitGroup/EditChitGroupPage';
import ViewChitGroupPage from '../modules/chit-groups/viewChitGroup/ViewChitGroupPage';
import PsoPage from '../modules/pso/PsoPage';
import AddPsoPage from '../modules/pso/addPso/AddPsoPage';
import EditPsoPage from '../modules/pso/editPso/EditPsoPage';
import ViewPsoPage from '../modules/pso/viewPso/ViewPsoPage';
import FdrPage from '../modules/fdr/FdrPage';
import AddFdrPage from '../modules/fdr/addFdr/AddFdrPage';
import EditFdrPage from '../modules/fdr/editFdr/EditFdrPage';
import ViewFdrPage from '../modules/fdr/viewFdr/ViewFdrPage';
import GroupCommencementPage from '../modules/groupCommencement/GroupCommencementPage';
import AddGroupCommencementPage from '../modules/groupCommencement/addGroupCommencement/AddGroupCommencementPage';
import EditGroupCommencementPage from '../modules/groupCommencement/editGroupCommencement/EditGroupCommencementPage';
import ViewGroupCommencementPage from '../modules/groupCommencement/viewGroupCommencement/ViewGroupCommencementPage';
import GroupSubscriberPage from '../modules/groupSubscribers/GroupSubscriberPage';
import AddGroupSubscriberPage from '../modules/groupSubscribers/addGroupSubscriber/AddGroupSubscriberPage';
import EditGroupSubscriberPage from '../modules/groupSubscribers/editGroupSubscriber/EditGroupSubscriberPage';
import ViewGroupSubscriberPage from '../modules/groupSubscribers/viewGroupSubscriber/ViewGroupSubscriberPage';
import GroupAccountStatementPage from '../modules/groupAccountStatement/GroupAccountStatementPage';
import GuarantorPage from '../modules/guarantors/GuarantorPage';
import AddGuarantorPage from '../modules/guarantors/addGuarantor/AddGuarantorPage';
import EditGuarantorPage from '../modules/guarantors/editGuarantor/EditGuarantorPage';
import ViewGuarantorPage from '../modules/guarantors/viewGuarantor/ViewGuarantorPage';
import GuarantorListPage from '../modules/guarantors/guarantorList/GuarantorListPage';
import GuarantorRegistrationPage from '../modules/guarantors/guarantorRegistration/GuarantorRegistrationPage';
import GuarantorSearchPage from '../modules/guarantors/guarantorSearch/GuarantorSearchPage';
import SuretyFormsPage from '../modules/guarantors/suretyForms/SuretyFormsPage';
import SuretyApprovalPage from '../modules/guarantors/suretyApproval/SuretyApprovalPage';
import ChitPledgeInformationPage from '../modules/guarantors/chitPledgeInformation/ChitPledgeInformationPage';
import SubscriberListPage from '../modules/subscribers/SubscriberListPage';
import MemberRegistrationPage from '../modules/subscribers/MemberRegistrationPage';
import EnrollmentManagementPage from '../modules/subscribers/EnrollmentManagementPage';
import SelfChitManagementPage from '../modules/subscribers/SelfChitManagementPage';
import SubscriberLedgerPage from '../modules/subscribers/SubscriberLedgerPage';
import SubscriberAccountCopyPage from '../modules/subscribers/SubscriberAccountCopyPage';
import MemberTransfersPage from '../modules/subscribers/MemberTransfersPage';
import MemberRemovalPage from '../modules/subscribers/MemberRemovalPage';
import AgentPage from '../modules/agents/AgentPage';
import AgentOpeningBalancePage from '../modules/agents/AgentOpeningBalancePage';
import AddAgentPage from '../modules/agents/addAgent/AddAgentPage';
import EditAgentPage from '../modules/agents/editAgent/EditAgentPage';
import ViewAgentPage from '../modules/agents/viewAgent/ViewAgentPage';
import AccountGroupPage from '../modules/account-groups/AccountGroupPage';
import AddAccountGroupPage from '../modules/account-groups/addAccountGroup/AddAccountGroupPage';
import EditAccountGroupPage from '../modules/account-groups/editAccountGroup/EditAccountGroupPage';
import ViewAccountGroupPage from '../modules/account-groups/viewAccountGroup/ViewAccountGroupPage';
import TRBookEntryListPage from '../modules/staff-tr-books/TRBookEntryListPage';
import AddTRBookEntryPage from '../modules/staff-tr-books/addTRBookEntry/AddTRBookEntryPage';
import EditTRBookEntryPage from '../modules/staff-tr-books/editTRBookEntry/EditTRBookEntryPage';
import TRBookIssueListPage from '../modules/staff-tr-books/TRBookIssueListPage';
import AddTRBookIssuePage from '../modules/staff-tr-books/addTRBookIssue/AddTRBookIssuePage';
import EditTRBookIssuePage from '../modules/staff-tr-books/editTRBookIssue/EditTRBookIssuePage';
import AccountPage from '../modules/accounts/AccountPage';
import AddAccountPage from '../modules/accounts/addAccount/AddAccountPage';
import EditAccountPage from '../modules/accounts/editAccount/EditAccountPage';
import ViewAccountPage from '../modules/accounts/viewAccount/ViewAccountPage';
import CostCategoryPage from '../modules/cost-categories/CostCategoryPage';
import AddCostCategoryPage from '../modules/cost-categories/addCostCategory/AddCostCategoryPage';
import EditCostCategoryPage from '../modules/cost-categories/editCostCategory/EditCostCategoryPage';
import ViewCostCategoryPage from '../modules/cost-categories/viewCostCategory/ViewCostCategoryPage';
import CostCenterPage from '../modules/costCenters/CostCenterPage';
import AddCostCenterPage from '../modules/costCenters/addCostCenter/AddCostCenterPage';
import EditCostCenterPage from '../modules/costCenters/editCostCenter/EditCostCenterPage';
import CostCenterProfilePage from '../modules/costCenters/CostCenterProfilePage';
import StandardNarrationPage from '../modules/standard-narrations/StandardNarrationPage';
import AddStandardNarrationPage from '../modules/standard-narrations/addStandardNarration/AddStandardNarrationPage';
import EditStandardNarrationPage from '../modules/standard-narrations/editStandardNarration/EditStandardNarrationPage';
import TransactionTypePage from '../modules/transaction-types/TransactionTypePage';
import AddTransactionTypePage from '../modules/transaction-types/addTransactionType/AddTransactionTypePage';
import EditTransactionTypePage from '../modules/transaction-types/editTransactionType/EditTransactionTypePage';
import AccountBudgetPage from '../modules/account-budgets/AccountBudgetPage';
import AccountTreePage from '../modules/accounts/AccountTreePage';
import BankPage from '../modules/banks/BankPage';
import BankFormPage from '../modules/banks/BankFormPage';
import TRBookPage from '../modules/tr-books/TRBookPage';
import AddTRBookPage from '../modules/tr-books/addTRBook/AddTRBookPage';
import TRBookRegisterPage from '../modules/tr-books/TRBookRegisterPage';
import SuiteFileMastersHubPage from '../modules/suiteFileMasters/SuiteFileMastersHubPage';
import CourtPage from '../modules/suiteFileMasters/courts/CourtPage';
import AddCourtPage from '../modules/suiteFileMasters/courts/addCourt/AddCourtPage';
import EditCourtPage from '../modules/suiteFileMasters/courts/editCourt/EditCourtPage';
import AdvocatePage from '../modules/suiteFileMasters/advocates/AdvocatePage';
import AddAdvocatePage from '../modules/suiteFileMasters/advocates/addAdvocate/AddAdvocatePage';
import EditAdvocatePage from '../modules/suiteFileMasters/advocates/editAdvocate/EditAdvocatePage';
import SuitCausePage from '../modules/suiteFileMasters/suitCauses/SuitCausePage';
import AddSuitCausePage from '../modules/suiteFileMasters/suitCauses/addSuitCause/AddSuitCausePage';
import EditSuitCausePage from '../modules/suiteFileMasters/suitCauses/editSuitCause/EditSuitCausePage';
import LegalHandoverPage from '../modules/suiteFileMasters/legalHandovers/LegalHandoverPage';
import AddLegalHandoverPage from '../modules/suiteFileMasters/legalHandovers/addLegalHandover/AddLegalHandoverPage';
import EditLegalHandoverPage from '../modules/suiteFileMasters/legalHandovers/editLegalHandover/EditLegalHandoverPage';
import SuitFilePage from '../modules/suiteFileMasters/suitFiles/SuitFilePage';
import AddSuitFilePage from '../modules/suiteFileMasters/suitFiles/addSuitFile/AddSuitFilePage';
import EditSuitFilePage from '../modules/suiteFileMasters/suitFiles/editSuitFile/EditSuitFilePage';
import CountryPage from '../modules/places/countries/CountryPage';
import AddCountryPage from '../modules/places/countries/addCountry/AddCountryPage';
import EditCountryPage from '../modules/places/countries/editCountry/EditCountryPage';
import StatePage from '../modules/places/states/StatePage';
import AddStatePage from '../modules/places/states/addState/AddStatePage';
import EditStatePage from '../modules/places/states/editState/EditStatePage';
import DistrictPage from '../modules/places/districts/DistrictPage';
import AddDistrictPage from '../modules/places/districts/addDistrict/AddDistrictPage';
import EditDistrictPage from '../modules/places/districts/editDistrict/EditDistrictPage';
import CityPage from '../modules/places/cities/CityPage';
import AddCityPage from '../modules/places/cities/addCity/AddCityPage';
import EditCityPage from '../modules/places/cities/editCity/EditCityPage';
import PlaceRoutePage from '../modules/places/routes/PlaceRoutePage';
import AddPlaceRoutePage from '../modules/places/routes/addRoute/AddRoutePage';
import EditPlaceRoutePage from '../modules/places/routes/editRoute/EditRoutePage';
import PlaceAreaPage from '../modules/places/areas/PlaceAreaPage';
import AddPlaceAreaPage from '../modules/places/areas/addArea/AddAreaPage';
import EditPlaceAreaPage from '../modules/places/areas/editArea/EditAreaPage';
import PlaceBankPage from '../modules/places/banks/PlaceBankPage';
import AddPlaceBankPage from '../modules/places/banks/addBank/AddBankPage';
import EditPlaceBankPage from '../modules/places/banks/editBank/EditBankPage';
import RolePage from '../modules/roles/RolePage';
import AddRolePage from '../modules/roles/addRole/AddRolePage';
import EditRolePage from '../modules/roles/editRole/EditRolePage';
import AddUserPage from '../modules/users/addUser/AddUserPage';
import EditUserPage from '../modules/users/editUser/EditUserPage';
import GeneralSettingsPage from '../modules/settings/generalSettings/GeneralSettingsPage';
import ReceiptCancellationPage from '../modules/settings/receiptCancellation/ReceiptCancellationPage';
import CancelMemberReceiptFormPage from '../modules/settings/receiptCancellation/CancelMemberReceiptFormPage';
import DailyEnrollmentRegisterPage from '../modules/reports/enrollments/DailyEnrollmentRegisterPage';
import GroupWiseMemberRegisterPage from '../modules/reports/enrollments/GroupWiseMemberRegisterPage';
import MemberAccountCopyPage, {
  MemberAccountCopyInstWisePage,
} from '../modules/reports/enrollments/MemberAccountCopyPage';
import {
  DailyMemberAccountCopyPage,
  WeeklyMemberAccountCopyPage,
} from '../modules/reports/enrollments/PeriodMemberAccountCopyPage';
import CollectionAgentMembersListPage from '../modules/reports/enrollments/CollectionAgentMembersListPage';
import TransferMemberListPage from '../modules/reports/enrollments/TransferMemberListPage';
import AreaWiseMemberListPage from '../modules/reports/enrollments/AreaWiseMemberListPage';
import CompanyInvestmentVacantChitsPage from '../modules/reports/enrollments/CompanyInvestmentVacantChitsPage';
import DailyCollectionRegisterPage from '../modules/reports/collections/DailyCollectionRegisterPage';
import DayToDayCollectionRegisterPage from '../modules/reports/collections/DayToDayCollectionRegisterPage';
import MonthlyCollectionAnalysisPage from '../modules/reports/collections/MonthlyCollectionAnalysisPage';
import CollectionAgentWisePage from '../modules/reports/collections/CollectionAgentWisePage';
import GroupWiseCollectionStatementPage from '../modules/reports/collections/GroupWiseCollectionStatementPage';
import {
  ObcOurAtOtherPage,
  ObcOtherAtOurPage,
} from '../modules/reports/collections/ObcCollectionPage';
import DcrSummaryPage from '../modules/reports/collections/DcrSummaryPage';
import DcrNewPage from '../modules/reports/collections/DcrNewPage';
import CollectionMonthWisePage from '../modules/reports/collections/CollectionMonthWisePage';
import DividendListPage from '../modules/reports/auctions/DividendListPage';
import BidRegister2Page from '../modules/reports/auctions/BidRegister2Page';
import SbListPage from '../modules/reports/auctions/SbListPage';
import GuarantorsListPage from '../modules/reports/auctions/GuarantorsListPage';
import GroupWiseDividendList2Page from '../modules/reports/auctions/GroupWiseDividendList2Page';
import AuctionChartPage from '../modules/reports/auctions/AuctionChartPage';
import FdrReleaseStatementPage from '../modules/reports/auctions/FdrReleaseStatementPage';
import MinutesFillingRegisterPage from '../modules/reports/auctions/MinutesFillingRegisterPage';
import GroupWiseOutstandingPage from '../modules/reports/outstandings/GroupWiseOutstandingPage';
import CollectionAgentWiseOutstandingPage from '../modules/reports/outstandings/CollectionAgentWiseOutstandingPage';
import SelfChitWiseOutstandingPage from '../modules/reports/outstandings/SelfChitWiseOutstandingPage';
import GroupWiseOutstandingMonthWisePage from '../modules/reports/outstandings/GroupWiseOutstandingMonthWisePage';
import AgentWiseOutstandingPage from '../modules/reports/outstandings/AgentWiseOutstandingPage';
import AreaWiseOutstandingPage from '../modules/reports/outstandings/AreaWiseOutstandingPage';
import CollectionAgentDefaultStatementPage from '../modules/reports/outstandings/CollectionAgentDefaultStatementPage';
import HonoredChequeRegisterPage from '../modules/reports/cheques/HonoredChequeRegisterPage';
import ChequeReturnStatementPage from '../modules/reports/cheques/ChequeReturnStatementPage';
import BankWiseDcrRegisterPage from '../modules/reports/cheques/BankWiseDcrRegisterPage';
import BpAdjustmentRegisterPage from '../modules/reports/adjustments/BpAdjustmentRegisterPage';
import AgentCommissionAdjustmentRegisterPage from '../modules/reports/adjustments/AgentCommissionAdjustmentRegisterPage';
import TransferAdjustmentsPage from '../modules/reports/adjustments/TransferAdjustmentsPage';
import RemovalAdjustmentRegisterPage from '../modules/reports/adjustments/RemovalAdjustmentRegisterPage';
import RemovalMemberListPage from '../modules/reports/removal-members/RemovalMemberListPage';
import RemovalMemberAccountCopyPage from '../modules/reports/removal-members/RemovalMemberAccountCopyPage';
import ReallotmentRegisterPage from '../modules/reports/removal-members/ReallotmentRegisterPage';
import FirstAuctionLetterPage from '../modules/reports/notices/FirstAuctionLetterPage';
import NoAuctionLetterPage from '../modules/reports/notices/NoAuctionLetterPage';
import OpenAuctionLetterPage from '../modules/reports/notices/OpenAuctionLetterPage';
import ChequeReturnLetterPage from '../modules/reports/notices/ChequeReturnLetterPage';
import {
  FinalReminderNoticePage,
  MrclLetterPage,
  PrlLetterPage,
  PrlgLetterPage,
  UcplLetterPage,
  YearEndingNoticePage,
} from '../modules/reports/notices/DueNoticeLetterPage';
import LegalNoticePage from '../modules/reports/notices/LegalNoticePage';
import { SpecimenAPage, SpecimenBPage } from '../modules/reports/notices/SpecimenLetterPage';
import NoticesIssuedSummaryPage from '../modules/reports/notices/NoticesIssuedSummaryPage';
import NoticesIssuedRegisterPage from '../modules/reports/notices/NoticesIssuedRegisterPage';
import BidPaymentReportPage from '../modules/reports/payments/BidPaymentReportPage';
import BidPaymentRegisterIIPage from '../modules/reports/payments/BidPaymentRegisterIIPage';
import BidPayableOutstandingPage from '../modules/reports/payments/BidPayableOutstandingPage';
import RemovalMembersPayableRegisterPage from '../modules/reports/payments/RemovalMembersPayableRegisterPage';
import AgentCommissionPayableRegisterPage from '../modules/reports/agents/AgentCommissionPayableRegisterPage';
import AgentWiseEnrollRegisterPage from '../modules/reports/agents/AgentWiseEnrollRegisterPage';
import AgentLedgerSummaryPage from '../modules/reports/agents/AgentLedgerSummaryPage';
import BusinessAgentReportPage from '../modules/reports/agents/BusinessAgentReportPage';
import BalanceSheetPage from '../modules/reports/accounts/BalanceSheetPage';
import VerticalBalanceSheetPage from '../modules/reports/accounts/VerticalBalanceSheetPage';
import ProfitAndLossPage from '../modules/reports/accounts/ProfitAndLossPage';
import TrialBalancePage from '../modules/reports/accounts/TrialBalancePage';
import PettyCashLedgerPage from '../modules/reports/accounts/PettyCashLedgerPage';
import CashBookPage from '../modules/reports/accounts/CashBookPage';
import DayBookPage from '../modules/reports/accounts/DayBookPage';
import PettyCashBookPage from '../modules/reports/accounts/PettyCashBookPage';
import BankBookPage from '../modules/reports/accounts/BankBookPage';
import JvRegisterPage from '../modules/reports/accounts/JvRegisterPage';
import BrsPage from '../modules/reports/accounts/BrsPage';
import MemberWiseOutstandingPage from '../modules/reports/new-reports/MemberWiseOutstandingPage';
import CollectionAgentSummaryPage from '../modules/reports/new-reports/CollectionAgentSummaryPage';
import PersonsReportPage from '../modules/reports/new-reports/PersonsReportPage';
import SubscriberWiseDailyAccountCopyPage from '../modules/reports/new-reports/SubscriberWiseDailyAccountCopyPage';
import AdvanceReceiptCollectionRegisterPage from '../modules/reports/new-reports/AdvanceReceiptCollectionRegisterPage';
import AdvanceReceiptCollectionAdjustmentsPage from '../modules/reports/new-reports/AdvanceReceiptCollectionAdjustmentsPage';
import GroupWiseConsolidationReportPage from '../modules/consolidation/GroupWiseConsolidationReportPage';
import {
  GroupWiseConsolidationNpsPage,
  GroupWiseConsolidationPsPage,
  GroupWiseConsolidationSbPage,
  GroupWiseConsolidationSfPage,
} from '../modules/consolidation/GroupWiseConsolidationPositionPage';
import GroupWiseTrialBalancePage from '../modules/consolidation/GroupWiseTrialBalancePage';
import ConsolidationCollectionReportPage from '../modules/consolidation/ConsolidationCollectionReportPage';
import DayToDayCollectionPage from '../modules/consolidation/DayToDayCollectionPage';
import GroupWiseRecoveryAnalysisPage from '../modules/consolidation/GroupWiseRecoveryAnalysisPage';
import NewlyCommencedAuctionTurnoverPage from '../modules/consolidation/NewlyCommencedAuctionTurnoverPage';
import MemberReceiptListPage from '../modules/member-receipts/MemberReceiptListPage';
import MemberReceiptFormPage from '../modules/member-receipts/MemberReceiptFormPage';
import DailyReceiptListPage from '../modules/member-receipts/DailyReceiptListPage';
import DailyReceiptFormPage from '../modules/member-receipts/DailyReceiptFormPage';
import DailyAdjReceiptListPage from '../modules/member-receipts/DailyAdjReceiptListPage';
import DailyAdjReceiptFormPage from '../modules/member-receipts/DailyAdjReceiptFormPage';
import SelfChitReceiptListPage from '../modules/member-receipts/SelfChitReceiptListPage';
import SelfChitReceiptFormPage from '../modules/member-receipts/SelfChitReceiptFormPage';
import WeeklyReceiptListPage from '../modules/member-receipts/WeeklyReceiptListPage';
import WeeklyReceiptFormPage from '../modules/member-receipts/WeeklyReceiptFormPage';
import AdvanceReceiptListPage from '../modules/member-receipts/AdvanceReceiptListPage';
import AdvanceReceiptFormPage from '../modules/member-receipts/AdvanceReceiptFormPage';
import SubscriptionRefundListPage from '../modules/subscription-refunds/SubscriptionRefundListPage';
import SubscriptionRefundFormPage from '../modules/subscription-refunds/SubscriptionRefundFormPage';
import SubRefPaymentListPage from '../modules/sub-ref-payments/SubRefPaymentListPage';
import SubRefPaymentFormPage from '../modules/sub-ref-payments/SubRefPaymentFormPage';
import ReceivedChequeListPage from '../modules/received-cheques/ReceivedChequeListPage';
import ReceivedChequeFormPage from '../modules/received-cheques/ReceivedChequeFormPage';
import IssuedChequeListPage from '../modules/issued-cheques/IssuedChequeListPage';
import IssuedChequeFormPage from '../modules/issued-cheques/IssuedChequeFormPage';
import BidOfferLetterListPage from '../modules/bid-offer-letters/BidOfferLetterListPage';
import BidOfferLetterFormPage from '../modules/bid-offer-letters/BidOfferLetterFormPage';
import AuctionEntryListPage from '../modules/auction-entries/AuctionEntryListPage';
import AuctionEntryFormPage from '../modules/auction-entries/AuctionEntryFormPage';
import BidPaymentListPage from '../modules/bid-payments/BidPaymentListPage';
import BidPaymentFormPage from '../modules/bid-payments/BidPaymentFormPage';
import MemberRemovalListPage from '../modules/member-removals/MemberRemovalListPage';
import MemberRemovalFormPage from '../modules/member-removals/MemberRemovalFormPage';
import MemberTransferListPage from '../modules/member-transfers/MemberTransferListPage';
import MemberTransferFormPage from '../modules/member-transfers/MemberTransferFormPage';
import RemovalPaymentListPage from '../modules/removal-payments/RemovalPaymentListPage';
import RemovalPaymentFormPage from '../modules/removal-payments/RemovalPaymentFormPage';
import BadDebitDeclarationListPage from '../modules/bad-debit-declarations/BadDebitDeclarationListPage';
import BadDebitDeclarationFormPage from '../modules/bad-debit-declarations/BadDebitDeclarationFormPage';
import BidAdvanceListPage from '../modules/bid-advances/BidAdvanceListPage';
import BidAdvanceFormPage from '../modules/bid-advances/BidAdvanceFormPage';
import CreditBalanceReturnListPage from '../modules/credit-balance-returns/CreditBalanceReturnListPage';
import CreditBalanceReturnFormPage from '../modules/credit-balance-returns/CreditBalanceReturnFormPage';
import ReallotmentListPage from '../modules/reallotments/ReallotmentListPage';
import ReallotmentFormPage from '../modules/reallotments/ReallotmentFormPage';
import PenaltyListPage from '../modules/penalties/PenaltyListPage';
import PenaltyFormPage from '../modules/penalties/PenaltyFormPage';
import SuretyFormIssueListPage from '../modules/surety-form-issues/SuretyFormIssueListPage';
import SuretyFormIssueFormPage from '../modules/surety-form-issues/SuretyFormIssueFormPage';
import SuretyFormSubmissionListPage from '../modules/surety-form-submissions/SuretyFormSubmissionListPage';
import SuretyFormSubmissionFormPage from '../modules/surety-form-submissions/SuretyFormSubmissionFormPage';
import SuretyFormApprovalListPage from '../modules/surety-form-approvals/SuretyFormApprovalListPage';
import SuretyFormApprovalFormPage from '../modules/surety-form-approvals/SuretyFormApprovalFormPage';
import ChitPledgeListPage from '../modules/chit-pledges/ChitPledgeListPage';
import ChitPledgeFormPage from '../modules/chit-pledges/ChitPledgeFormPage';
import AgentCommissionBillListPage from '../modules/agent-commission-bills/AgentCommissionBillListPage';
import AgentCommissionBillFormPage from '../modules/agent-commission-bills/AgentCommissionBillFormPage';
import AgentCommissionPaymentListPage from '../modules/agent-commission-payments/AgentCommissionPaymentListPage';
import AgentCommissionPaymentFormPage from '../modules/agent-commission-payments/AgentCommissionPaymentFormPage';
import AgentAdvancePaymentListPage from '../modules/agent-advance-payments/AgentAdvancePaymentListPage';
import AgentAdvancePaymentFormPage from '../modules/agent-advance-payments/AgentAdvancePaymentFormPage';
import CashReceiptListPage from '../modules/cash-receipts/CashReceiptListPage';
import CashReceiptFormPage from '../modules/cash-receipts/CashReceiptFormPage';
import CashPaymentListPage from '../modules/cash-payments/CashPaymentListPage';
import CashPaymentFormPage from '../modules/cash-payments/CashPaymentFormPage';
import PettyCashReceiptListPage from '../modules/petty-cash-receipts/PettyCashReceiptListPage';
import PettyCashReceiptFormPage from '../modules/petty-cash-receipts/PettyCashReceiptFormPage';
import PettyCashPaymentListPage from '../modules/petty-cash-payments/PettyCashPaymentListPage';
import PettyCashPaymentFormPage from '../modules/petty-cash-payments/PettyCashPaymentFormPage';
import BankDepositListPage from '../modules/bank-deposits/BankDepositListPage';
import BankDepositFormPage from '../modules/bank-deposits/BankDepositFormPage';
import BankPaymentListPage from '../modules/bank-payments/BankPaymentListPage';
import BankPaymentFormPage from '../modules/bank-payments/BankPaymentFormPage';
import JournalVoucherListPage from '../modules/journal-vouchers/JournalVoucherListPage';
import JournalVoucherFormPage from '../modules/journal-vouchers/JournalVoucherFormPage';
import SuitFileExpenseListPage from '../modules/suit-file-expenses/SuitFileExpenseListPage';
import SuitFileExpenseFormPage from '../modules/suit-file-expenses/SuitFileExpenseFormPage';
import CourtDairyListPage from '../modules/court-dairy/CourtDairyListPage';
import CourtDairyFormPage from '../modules/court-dairy/CourtDairyFormPage';
import SuitFileDecreeListPage from '../modules/suit-file-decrees/SuitFileDecreeListPage';
import SuitFileDecreeFormPage from '../modules/suit-file-decrees/SuitFileDecreeFormPage';
import SuitFileEpDeclarationListPage from '../modules/suit-file-ep-declarations/SuitFileEpDeclarationListPage';
import SuitFileEpDeclarationFormPage from '../modules/suit-file-ep-declarations/SuitFileEpDeclarationFormPage';
import SuitFileEpAttachmentListPage from '../modules/suit-file-ep-attachments/SuitFileEpAttachmentListPage';
import SuitFileEpAttachmentFormPage from '../modules/suit-file-ep-attachments/SuitFileEpAttachmentFormPage';
import SuitFileSettlementListPage from '../modules/suit-file-settlements/SuitFileSettlementListPage';
import SuitFileSettlementFormPage from '../modules/suit-file-settlements/SuitFileSettlementFormPage';
import SuitFileEpClosingListPage from '../modules/suit-file-ep-closings/SuitFileEpClosingListPage';
import SuitFileEpClosingFormPage from '../modules/suit-file-ep-closings/SuitFileEpClosingFormPage';
import SuitFileReceiptListPage from '../modules/suit-file-receipts/SuitFileReceiptListPage';
import SuitFileReceiptFormPage from '../modules/suit-file-receipts/SuitFileReceiptFormPage';
import PosDownloadFilePage from '../modules/pos/PosDownloadFilePage';
import PosUploadFilePage from '../modules/pos/PosUploadFilePage';
import UserManagementPage from '../modules/userAccess/UserManagementPage';
import UserAccessControlPage from '../modules/userAccess/UserAccessControlPage';
import AssignUserRightsPage from '../modules/userAccess/AssignUserRightsPage';
import LoginHistoryPage from '../modules/userAccess/LoginHistoryPage';
import AuditLogsPage from '../modules/userAccess/AuditLogsPage';
import SectionHubPage from '../modules/common/SectionHubPage';

/** Paths that already have dedicated <Route> elements above the menuLeaves mapper. */
const EXPLICIT_MENU_PATHS = new Set([
  '/dashboard/overview',
  '/consolidation/group-wise-consolidation-report',
  '/consolidation/group-wise-consolidation-for-sb',
  '/consolidation/group-wise-consolidation-for-sf',
  '/consolidation/group-wise-consolidation-for-nps',
  '/consolidation/group-wise-consolidation-for-ps',
  '/consolidation/groupwise-trailbalance',
  '/consolidation/collection-report',
  '/consolidation/day-to-day-collection',
  '/consolidation/group-wise-recovery-analysis',
  '/consolidation/newly-commenced-auction-turnover',
  '/organization/branch-management',
  '/organization/branch-management/add',
  '/organization/department-management',
  '/organization/department-management/add',
  '/organization/designation-management',
  '/organization/designation-management/add',
  '/organization/branch-wise-settings',
  '/masters/member-management',
  '/masters/member-management/add',
  '/masters/members/enrolment-entry',
  '/masters/members/enrolment-entry-list',
  '/masters/members/self-chit-entry',
  '/masters/members/self-chit-entry-list',
  '/masters/chit-group-management',
  '/masters/chit-group-management/add',
  '/chit-group/pso-information',
  '/chit-group/fdr-information',
  '/chit-group/group-commencement',
  '/chit-group/group-subscribers',
  '/masters/guarantor-management',
  '/masters/guarantor-management/add',
  '/masters/agent-management',
  '/masters/agent-management/add',
  '/masters/agent-management/opening-balance',
  '/masters/account-groups',
  '/masters/account-groups/add',
  '/masters/accounts',
  '/masters/accounts/add',
  '/masters/cost-categories',
  '/masters/cost-categories/add',
  '/masters/cost-centers',
  '/masters/cost-centers/add',
  '/masters/standard-narrations',
  '/masters/standard-narrations/add',
  '/masters/transaction-types',
  '/masters/transaction-types/add',
  '/masters/account-budgets',
  '/masters/account-budgets/add',
  '/masters/accounts/account-tree',
  '/masters/banks',
  '/masters/banks/add',
  '/masters/tr-book-management',
  '/masters/tr-book-management/add',
  '/masters/tr-book-entries',
  '/masters/tr-book-entries/new',
  '/masters/tr-book-issues',
  '/masters/tr-book-issues/new',
  '/masters/staffpage',
  '/masters/staffpage/new',
  '/suite-file-masters/overview',
  '/suite-file-masters/courts',
  '/suite-file-masters/courts/add',
  '/suite-file-masters/advocates',
  '/suite-file-masters/advocates/add',
  '/suite-file-masters/suit-causes',
  '/suite-file-masters/suit-causes/add',
  '/suite-file-masters/legal-handovers',
  '/suite-file-masters/legal-handovers/add',
  '/suite-file-masters/suit-files',
  '/suite-file-masters/suit-files/add',
  '/places/countries',
  '/places/countries/add',
  '/places/states',
  '/places/states/add',
  '/places/districts',
  '/places/districts/add',
  '/places/cities',
  '/places/cities/add',
  '/places/routes',
  '/places/routes/add',
  '/places/areas',
  '/places/areas/add',
  '/places/banks',
  '/places/banks/add',
  '/subscriber/subscriber-list',
  '/subscriber/member-registration',
  '/subscriber/enrollment-management',
  '/subscriber/self-chit-management',
  '/subscriber/subscriber-ledger',
  '/subscriber/subscriber-account-copy',
  '/subscriber/member-transfers',
  '/subscriber/member-removal',
  '/guarantor/guarantor-list',
  '/guarantor/guarantor-registration',
  '/guarantor/guarantor-search',
  '/guarantor/surety-forms',
  '/guarantor/surety-approval',
  '/guarantor/chit-pledge-information',
  '/settings/general-settings',
  '/settings/receipt-cancellation',
  '/settings/receipt-cancellation/add',
  '/transactions/members/member-receipt-entry',
  '/transactions/members/member-receipt-entry-list',
  '/transactions/members/daily-receipt-entry',
  '/transactions/members/daily-receipt-entry-list',
  '/transactions/members/daily-adj-receipt-entry',
  '/transactions/members/daily-adj-receipt-entry-list',
  '/transactions/members/self-chit-receipt-entry',
  '/transactions/members/self-chit-receipt-entry-list',
  '/transactions/members/weekly-receipt-entry',
  '/transactions/members/weekly-receipt-entry-list',
  '/transactions/members/advance-receipt-entry',
  '/transactions/members/advance-receipt-entry-list',
  '/transactions/members/member-receipt-entry?mode=Adv.%20Rct.%20Adj',
  '/transactions/members/subscription-refund-entry',
  '/transactions/members/subscription-refund-entry-list',
  '/transactions/members/payments-to-sub-ref-entry',
  '/transactions/members/payments-to-sub-ref-entry-list',
  '/transactions/members/received-cheques',
  '/transactions/members/received-cheques-list',
  '/transactions/members/issued-cheques',
  '/transactions/members/issued-cheques-list',
  '/transactions/members/bid-offer-letter-entry',
  '/transactions/members/bid-offer-letter-entry-list',
  '/transactions/members/auction-entry',
  '/transactions/members/auction-entry-list',
  '/transactions/members/bid-payment-entry',
  '/transactions/members/bid-payment-entry-list',
  '/transactions/members/member-removal-entry',
  '/transactions/members/member-removal-entry-list',
  '/transactions/members/member-transfer-entry',
  '/transactions/members/member-transfer-entry-list',
  '/transactions/members/payments-to-member-removal-entry',
  '/transactions/members/payments-to-member-removal-entry-list',
  '/transactions/members/bad-debit-declaration-entry',
  '/transactions/members/bad-debit-declaration-entry-list',
  '/transactions/members/bid-advance-entry',
  '/transactions/members/bid-advance-entry-list',
  '/transactions/members/credit-balance-return-entry',
  '/transactions/members/credit-balance-return-entry-list',
  '/transactions/members/re-allotment-entry',
  '/transactions/members/re-allotment-entry-list',
  '/transactions/members/penalties-entry',
  '/transactions/members/penalties-entry-list',
  '/transactions/guarantors/surety-forms-issue-entry',
  '/transactions/guarantors/surety-forms-issue-entry-list',
  '/transactions/guarantors/surety-forms-submission-entry',
  '/transactions/guarantors/surety-forms-submission-entry-list',
  '/transactions/guarantors/surety-forms-approval-entry',
  '/transactions/guarantors/surety-forms-approval-entry-list',
  '/transactions/guarantors/chit-pledge-information-entry',
  '/transactions/guarantors/chit-pledge-information-entry-list',
  '/transactions/agents/agent-commission-bill-entry',
  '/transactions/agents/agent-commission-bill-entry-list',
  '/transactions/agents/agent-commission-payment-entry',
  '/transactions/agents/agent-commission-payment-entry-list',
  '/transactions/agents/agent-advance-payment-entry',
  '/transactions/agents/agent-advance-payment-entry-list',
  '/transactions/accounts/cash-receipts',
  '/transactions/accounts/cash-receipts-list',
  '/transactions/accounts/cash-payments',
  '/transactions/accounts/cash-payments-list',
  '/transactions/accounts/petty-cash-receipts',
  '/transactions/accounts/petty-cash-receipts-list',
  '/transactions/accounts/petty-cash-payments',
  '/transactions/accounts/petty-cash-payments-list',
  '/transactions/accounts/bank-deposit-entry',
  '/transactions/accounts/bank-deposit-entry-list',
  '/transactions/accounts/bank-payments',
  '/transactions/accounts/bank-payments-list',
  '/transactions/accounts/journal-voucher',
  '/transactions/accounts/journal-voucher-list',
  '/transactions/suite-file/suite-file-expenses-entry',
  '/transactions/suite-file/suite-file-expenses-entry-list',
  '/transactions/suite-file/court-dairy-entry',
  '/transactions/suite-file/court-dairy-entry-list',
  '/transactions/suite-file/decree-details-entry',
  '/transactions/suite-file/decree-details-entry-list',
  '/transactions/suite-file/ep-declaration-entry',
  '/transactions/suite-file/ep-declaration-entry-list',
  '/transactions/suite-file/ep-attachments-entry',
  '/transactions/suite-file/ep-attachments-entry-list',
  '/transactions/suite-file/suite-file-settlement-entry',
  '/transactions/suite-file/suite-file-settlement-entry-list',
  '/transactions/suite-file/ep-closing-entry',
  '/transactions/suite-file/ep-closing-entry-list',
  '/transactions/suite-file/suite-filed-receipt-entry',
  '/transactions/suite-file/suite-filed-receipt-entry-list',
  '/transactions/pos/download-file',
  '/transactions/pos/upload-file',
  '/user-access/role-management',
  '/user-access/role-management/add',
  '/user-access/user-access-control',
  '/user-access/login-history',
  '/user-access/audit-logs',
  '/hr/employee-information',
  '/hr/attendance/attendance-entry',
  '/hr/attendance/attendance-list',
  '/hr/attendance/attendance-summary',
  '/hr/leave-management/leave-type-entry',
  '/hr/leave-management/leave-type-list',
  '/hr/leave-management/leave-application',
  '/hr/leave-management/leave-application-list',
  '/hr/leave-management/leave-approval',
  '/hr/leave-management/leave-register',
  '/hr/payroll/salary-structure',
  '/hr/payroll/salary-structure-list',
  '/hr/payroll/salary-processing',
  '/hr/payroll/salary-processing-list',
  '/hr/payroll/salary-payment',
  '/hr/payroll/salary-payment-list',
  '/hr/payroll/payslip',
  '/hr/hr-reports/employee-report',
  '/hr/hr-reports/attendance-report',
  '/hr/hr-reports/leave-report',
  '/hr/hr-reports/salary-report',
]);

/*
 * This function is used to define the pageElement type.
*/
const pageElement = (page: (typeof menuLeaves)[number]['page']) => {
  switch (page) {
    case 'dashboard':
      return <OverviewDashboardPage />;
    case 'branch':
      return <BranchPage />;
    case 'department':
      return <DepartmentPage />;
    case 'designation':
      return <DesignationPage />;
    case 'area':
      return <AreaPage />;
    case 'route':
      return <RoutePage />;
    case 'branchSettings':
      return <BranchSettingsPage />;
    case 'staff':
      return <AddStaffPage />;
    case 'staffList':
      return <StaffPage />;
    case 'role':
      return <RolePage />;
    case 'customer':
      return <MemberPage />;
    case 'enrollment':
      return <AddEnrollmentPage />;
    case 'enrollmentList':
      return <EnrollmentListPage />;
    case 'selfChit':
      return <AddSelfChitPage />;
    case 'selfChitList':
      return <SelfChitListPage />;
    case 'chitGroup':
      return <ChitGroupPage />;
    case 'chitGroupCreate':
      return <AddChitGroupPage />;
    case 'pso':
      return <PsoPage />;
    case 'fdr':
      return <FdrPage />;
    case 'groupCommencement':
      return <GroupCommencementPage />;
    case 'groupSubscribers':
      return <GroupSubscriberPage />;
    case 'guarantor':
      return <AddGuarantorPage />;
    case 'guarantorList':
      return <GuarantorPage />;
    case 'agent':
      return <AddAgentPage />;
    case 'agentList':
      return <AgentPage />;
    case 'agentOpeningBalance':
      return <AgentOpeningBalancePage />;
    case 'accountGroup':
      return <AddAccountGroupPage />;
    case 'accountGroupList':
      return <AccountGroupPage />;
    case 'account':
      return <AddAccountPage />;
    case 'accountList':
      return <AccountPage />;
    case 'costCategory':
      return <AddCostCategoryPage />;
    case 'costCategoryList':
      return <CostCategoryPage />;
    case 'costCenter':
      return <AddCostCenterPage />;
    case 'costCenterList':
      return <CostCenterPage />;
    case 'standardNarration':
      return <AddStandardNarrationPage />;
    case 'standardNarrationList':
      return <StandardNarrationPage />;
    case 'transactionType':
      return <AddTransactionTypePage />;
    case 'transactionTypeList':
      return <TransactionTypePage />;
    case 'accountBudget':
      return <AccountBudgetPage />;
    case 'accountTree':
      return <AccountTreePage />;
    case 'bank':
      return <BankPage />;
    case 'trBook':
      return <TRBookPage />;
    case 'trBookEntry':
      return <AddTRBookEntryPage />;
    case 'trBookEntryList':
      return <TRBookEntryListPage />;
    case 'trBookIssue':
      return <AddTRBookIssuePage />;
    case 'trBookIssueList':
      return <TRBookIssueListPage />;
    case 'suiteFileMasters':
      return <SuiteFileMastersHubPage />;
    case 'court':
      return <CourtPage />;
    case 'advocate':
      return <AdvocatePage />;
    case 'suitCause':
      return <SuitCausePage />;
    case 'legalHandover':
      return <LegalHandoverPage />;
    case 'suitFile':
      return <SuitFilePage />;
    case 'placeCountry':
      return <CountryPage />;
    case 'placeState':
      return <StatePage />;
    case 'placeDistrict':
      return <DistrictPage />;
    case 'placeCity':
      return <CityPage />;
    case 'placeRoute':
      return <PlaceRoutePage />;
    case 'placeArea':
      return <PlaceAreaPage />;
    case 'placeBank':
      return <PlaceBankPage />;
    case 'generalSettings':
      return <GeneralSettingsPage />;
    case 'receiptCancellation':
      return <ReceiptCancellationPage />;
    case 'dailyEnrollRegister':
      return <DailyEnrollmentRegisterPage />;
    case 'groupWiseMemberRegister':
      return <GroupWiseMemberRegisterPage />;
    case 'memberAccountCopy':
      return <MemberAccountCopyPage />;
    case 'dailyMemberAccountCopy':
      return <DailyMemberAccountCopyPage />;
    case 'weeklyMemberAccountCopy':
      return <WeeklyMemberAccountCopyPage />;
    case 'collectionAgentMemberList':
      return <CollectionAgentMembersListPage />;
    case 'transferAgentMemberList':
      return <TransferMemberListPage />;
    case 'areaWiseMemberList':
      return <AreaWiseMemberListPage />;
    case 'companyInvestmentVacantChits':
      return <CompanyInvestmentVacantChitsPage />;
    case 'memberAccountCopyInstWise':
      return <MemberAccountCopyInstWisePage />;
    case 'dailyCollectionRegister':
      return <DailyCollectionRegisterPage />;
    case 'dayToDayCollectionRegister':
      return <DayToDayCollectionRegisterPage />;
    case 'monthlyCollectionAnalysis':
      return <MonthlyCollectionAnalysisPage />;
    case 'collectionAgentWise':
      return <CollectionAgentWisePage />;
    case 'groupWiseCollectionStatement':
      return <GroupWiseCollectionStatementPage />;
    case 'obcAtOtherBranch':
      return <ObcOurAtOtherPage />;
    case 'obcAtOurBranch':
      return <ObcOtherAtOurPage />;
    case 'dcrSummary':
      return <DcrSummaryPage />;
    case 'dcrNew':
      return <DcrNewPage />;
    case 'collectionMonthWise':
      return <CollectionMonthWisePage />;
    case 'dividendList':
      return <DividendListPage />;
    case 'bidRegister2':
      return <BidRegister2Page />;
    case 'sbList':
      return <SbListPage />;
    case 'guarantorsList':
      return <GuarantorsListPage />;
    case 'groupWiseDividendList2':
      return <GroupWiseDividendList2Page />;
    case 'auctionChart':
      return <AuctionChartPage />;
    case 'fdrReleaseStatement':
      return <FdrReleaseStatementPage />;
    case 'minutesFillingRegister':
      return <MinutesFillingRegisterPage />;
    case 'groupWiseOutstanding':
      return <GroupWiseOutstandingPage />;
    case 'collectionAgentWiseOutstanding':
      return <CollectionAgentWiseOutstandingPage />;
    case 'selfChitWiseOutstanding':
      return <SelfChitWiseOutstandingPage />;
    case 'groupWiseOutstandingMonthWise':
      return <GroupWiseOutstandingMonthWisePage />;
    case 'agentWiseOutstanding':
      return <AgentWiseOutstandingPage />;
    case 'areaWiseOutstanding':
      return <AreaWiseOutstandingPage />;
    case 'collectionAgentWiseDefaultStatement':
      return <CollectionAgentDefaultStatementPage />;
    case 'honoredChequeRegister':
      return <HonoredChequeRegisterPage />;
    case 'chequeReturnStatement':
      return <ChequeReturnStatementPage />;
    case 'bankWiseDcrRegister':
      return <BankWiseDcrRegisterPage />;
    case 'bpAdjustmentRegister':
      return <BpAdjustmentRegisterPage />;
    case 'agentCommissionAdjustmentRegister':
      return <AgentCommissionAdjustmentRegisterPage />;
    case 'transferAdjustments':
      return <TransferAdjustmentsPage />;
    case 'removalAdjustmentsRegister':
      return <RemovalAdjustmentRegisterPage />;
    case 'removalMemberList':
      return <RemovalMemberListPage />;
    case 'removalMemberAccountCopy':
      return <RemovalMemberAccountCopyPage />;
    case 'reallotmentRegister':
      return <ReallotmentRegisterPage />;
    case 'firstAuctionLetter':
      return <FirstAuctionLetterPage />;
    case 'noAuctionLetter':
      return <NoAuctionLetterPage />;
    case 'openAuctionLetter':
      return <OpenAuctionLetterPage />;
    case 'yearEndingNotice':
      return <YearEndingNoticePage />;
    case 'chequeReturnLetter':
      return <ChequeReturnLetterPage />;
    case 'ucplLetter':
      return <UcplLetterPage />;
    case 'prlLetter':
      return <PrlLetterPage />;
    case 'prlgLetter':
      return <PrlgLetterPage />;
    case 'mrclLetter':
      return <MrclLetterPage />;
    case 'finalReminderNotice':
      return <FinalReminderNoticePage />;
    case 'legalNotice':
      return <LegalNoticePage />;
    case 'specimenA':
      return <SpecimenAPage />;
    case 'specimenB':
      return <SpecimenBPage />;
    case 'noticesIssuedSummary':
      return <NoticesIssuedSummaryPage />;
    case 'noticesIssuedRegister':
      return <NoticesIssuedRegisterPage />;
    case 'bidPaymentReport':
      return <BidPaymentReportPage />;
    case 'bidPaymentRegisterII':
      return <BidPaymentRegisterIIPage />;
    case 'bidPayableOutstanding':
      return <BidPayableOutstandingPage />;
    case 'removalMembersPayableRegister':
      return <RemovalMembersPayableRegisterPage />;
    case 'agentCommissionPayableRegister':
      return <AgentCommissionPayableRegisterPage />;
    case 'agentWiseEnrollRegister':
      return <AgentWiseEnrollRegisterPage />;
    case 'agentLedgerSummary':
      return <AgentLedgerSummaryPage />;
    case 'businessAgentReport':
      return <BusinessAgentReportPage />;
    case 'balanceSheet':
      return <BalanceSheetPage />;
    case 'verticalBalanceSheet':
      return <VerticalBalanceSheetPage />;
    case 'profitAndLoss':
      return <ProfitAndLossPage />;
    case 'trialBalance':
      return <TrialBalancePage />;
    case 'pettyCashLedger':
      return <PettyCashLedgerPage />;
    case 'cashBook':
      return <CashBookPage />;
    case 'dayBook':
      return <DayBookPage />;
    case 'pettyCashBook':
      return <PettyCashBookPage />;
    case 'bankBook':
      return <BankBookPage />;
    case 'jvRegister':
      return <JvRegisterPage />;
    case 'brsReport':
      return <BrsPage />;
    case 'memberWiseOutstanding':
      return <MemberWiseOutstandingPage />;
    case 'collectionAgentSummary':
      return <CollectionAgentSummaryPage />;
    case 'personsReport':
      return <PersonsReportPage />;
    case 'subscriberWiseDailyAccountCopy':
      return <SubscriberWiseDailyAccountCopyPage />;
    case 'advanceReceiptCollectionRegister':
      return <AdvanceReceiptCollectionRegisterPage />;
    case 'advanceReceiptCollectionAdjustments':
      return <AdvanceReceiptCollectionAdjustmentsPage />;
    case 'memberReceipt':
      return <MemberReceiptFormPage />;
    case 'memberReceiptList':
      return <MemberReceiptListPage />;
    case 'dailyReceipt':
      return <DailyReceiptFormPage />;
    case 'dailyReceiptList':
      return <DailyReceiptListPage />;
    case 'dailyAdjReceipt':
      return <DailyAdjReceiptFormPage />;
    case 'dailyAdjReceiptList':
      return <DailyAdjReceiptListPage />;
    case 'selfChitReceipt':
      return <SelfChitReceiptFormPage />;
    case 'selfChitReceiptList':
      return <SelfChitReceiptListPage />;
    case 'weeklyReceipt':
      return <WeeklyReceiptFormPage />;
    case 'weeklyReceiptList':
      return <WeeklyReceiptListPage />;
    case 'advanceReceipt':
      return <AdvanceReceiptFormPage />;
    case 'advanceReceiptList':
      return <AdvanceReceiptListPage />;
    case 'subscriptionRefund':
      return <SubscriptionRefundFormPage />;
    case 'subscriptionRefundList':
      return <SubscriptionRefundListPage />;
    case 'subRefPayment':
      return <SubRefPaymentFormPage />;
    case 'subRefPaymentList':
      return <SubRefPaymentListPage />;
    case 'receivedCheque':
      return <ReceivedChequeFormPage />;
    case 'receivedChequeList':
      return <ReceivedChequeListPage />;
    case 'issuedCheque':
      return <IssuedChequeFormPage />;
    case 'issuedChequeList':
      return <IssuedChequeListPage />;
    case 'bidOfferLetter':
      return <BidOfferLetterFormPage />;
    case 'bidOfferLetterList':
      return <BidOfferLetterListPage />;
    case 'auctionEntry':
      return <AuctionEntryFormPage />;
    case 'auctionEntryList':
      return <AuctionEntryListPage />;
    case 'bidPayment':
      return <BidPaymentFormPage />;
    case 'bidPaymentList':
      return <BidPaymentListPage />;
    case 'memberRemoval':
      return <MemberRemovalFormPage />;
    case 'memberRemovalList':
      return <MemberRemovalListPage />;
    case 'memberTransfer':
      return <MemberTransferFormPage />;
    case 'memberTransferList':
      return <MemberTransferListPage />;
    case 'removalPayment':
      return <RemovalPaymentFormPage />;
    case 'removalPaymentList':
      return <RemovalPaymentListPage />;
    case 'badDebitDeclaration':
      return <BadDebitDeclarationFormPage />;
    case 'badDebitDeclarationList':
      return <BadDebitDeclarationListPage />;
    case 'bidAdvance':
      return <BidAdvanceFormPage />;
    case 'bidAdvanceList':
      return <BidAdvanceListPage />;
    case 'creditBalanceReturn':
      return <CreditBalanceReturnFormPage />;
    case 'creditBalanceReturnList':
      return <CreditBalanceReturnListPage />;
    case 'reallotment':
      return <ReallotmentFormPage />;
    case 'reallotmentList':
      return <ReallotmentListPage />;
    case 'penalty':
      return <PenaltyFormPage />;
    case 'penaltyList':
      return <PenaltyListPage />;
    case 'suretyFormIssue':
      return <SuretyFormIssueFormPage />;
    case 'suretyFormIssueList':
      return <SuretyFormIssueListPage />;
    case 'suretyFormSubmission':
      return <SuretyFormSubmissionFormPage />;
    case 'suretyFormSubmissionList':
      return <SuretyFormSubmissionListPage />;
    case 'suretyFormApproval':
      return <SuretyFormApprovalFormPage />;
    case 'suretyFormApprovalList':
      return <SuretyFormApprovalListPage />;
    case 'chitPledge':
      return <ChitPledgeFormPage />;
    case 'chitPledgeList':
      return <ChitPledgeListPage />;
    case 'agentCommissionBill':
      return <AgentCommissionBillFormPage />;
    case 'agentCommissionBillList':
      return <AgentCommissionBillListPage />;
    case 'agentCommissionPayment':
      return <AgentCommissionPaymentFormPage />;
    case 'agentCommissionPaymentList':
      return <AgentCommissionPaymentListPage />;
    case 'agentAdvancePayment':
      return <AgentAdvancePaymentFormPage />;
    case 'agentAdvancePaymentList':
      return <AgentAdvancePaymentListPage />;
    case 'cashReceipt':
      return <CashReceiptFormPage />;
    case 'cashReceiptList':
      return <CashReceiptListPage />;
    case 'cashPayment':
      return <CashPaymentFormPage />;
    case 'cashPaymentList':
      return <CashPaymentListPage />;
    case 'pettyCashReceipt':
      return <PettyCashReceiptFormPage />;
    case 'pettyCashReceiptList':
      return <PettyCashReceiptListPage />;
    case 'pettyCashPayment':
      return <PettyCashPaymentFormPage />;
    case 'pettyCashPaymentList':
      return <PettyCashPaymentListPage />;
    case 'bankDeposit':
      return <BankDepositFormPage />;
    case 'bankDepositList':
      return <BankDepositListPage />;
    case 'bankPayment':
      return <BankPaymentFormPage />;
    case 'bankPaymentList':
      return <BankPaymentListPage />;
    case 'journalVoucher':
      return <JournalVoucherFormPage />;
    case 'journalVoucherList':
      return <JournalVoucherListPage />;
    case 'suitFileExpense':
      return <SuitFileExpenseFormPage />;
    case 'suitFileExpenseList':
      return <SuitFileExpenseListPage />;
    case 'courtDairy':
      return <CourtDairyFormPage />;
    case 'courtDairyList':
      return <CourtDairyListPage />;
    case 'suitFileDecree':
      return <SuitFileDecreeFormPage />;
    case 'suitFileDecreeList':
      return <SuitFileDecreeListPage />;
    case 'suitFileEpDeclaration':
      return <SuitFileEpDeclarationFormPage />;
    case 'suitFileEpDeclarationList':
      return <SuitFileEpDeclarationListPage />;
    case 'suitFileEpAttachment':
      return <SuitFileEpAttachmentFormPage />;
    case 'suitFileEpAttachmentList':
      return <SuitFileEpAttachmentListPage />;
    case 'suitFileSettlement':
      return <SuitFileSettlementFormPage />;
    case 'suitFileSettlementList':
      return <SuitFileSettlementListPage />;
    case 'suitFileEpClosing':
      return <SuitFileEpClosingFormPage />;
    case 'suitFileEpClosingList':
      return <SuitFileEpClosingListPage />;
    case 'suitFileReceipt':
      return <SuitFileReceiptFormPage />;
    case 'suitFileReceiptList':
      return <SuitFileReceiptListPage />;
    case 'posDownload':
      return <PosDownloadFilePage />;
    case 'posUpload':
      return <PosUploadFilePage />;
    case 'userManagement':
      return <UserManagementPage />;
    case 'userAccessControl':
      return <UserAccessControlPage />;
    case 'assignUserRights':
      return <AssignUserRightsPage />;
    case 'loginHistory':
      return <LoginHistoryPage />;
    case 'auditLogs':
      return <AuditLogsPage />;
    default:
      return <ModulePage />;
  }
};

/*
 * This function is used to define the AppRoutes type.
*/
export default function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <AuthLayout>
            <LoginPage />
          </AuthLayout>
        }
      />

      <Route element={<AdminLayout />}>
        <Route path="/dashboard" element={<Navigate to="/dashboard/overview" replace />} />
        <Route path="/dashboard/overview" element={<OverviewDashboardPage />} />

        <Route path="/hub/:sectionId" element={<SectionHubPage />} />
        <Route path="/hub/:sectionId/:groupSlug" element={<SectionHubPage />} />

        {/* Concrete CRUD routes first so they win over menu placeholders */}
        <Route path="/organization/branch-management" element={<BranchPage />} />
        <Route path="/organization/branch-management/add" element={<AddBranchPage />} />
        <Route path="/organization/branch-management/:branchID/edit" element={<EditBranchPage />} />
        <Route path="/organization/branch-management/:branchID/view" element={<ViewBranchPage />} />
        <Route path="/organization/department-management" element={<DepartmentPage />} />
        <Route path="/organization/department-management/add" element={<AddDepartmentPage />} />
        <Route path="/organization/designation-management" element={<DesignationPage />} />
        <Route path="/organization/designation-management/add" element={<AddDesignationPage />} />
        <Route path="/organization/area-management" element={<AreaPage />} />
        <Route path="/organization/area-management/add" element={<AddAreaPage />} />
        <Route path="/organization/route-management" element={<RoutePage />} />
        <Route path="/organization/route-management/add" element={<AddRoutePage />} />
        <Route path="/organization/branch-wise-settings" element={<BranchSettingsPage />} />

        <Route path="/masters/member-management" element={<MemberPage />} />
        <Route path="/masters/member-management/add" element={<AddMemberPage />} />
        <Route path="/masters/member-management/:id/edit" element={<EditMemberPage />} />
        <Route path="/masters/member-management/:id/view" element={<ViewMemberPage />} />

        <Route path="/masters/members/enrolment-entry" element={<AddEnrollmentPage />} />
        <Route
          path="/masters/members/enrolment-entry/:id/edit"
          element={<EditEnrollmentPage />}
        />
        <Route
          path="/masters/members/enrolment-entry/:id/view"
          element={<ViewEnrollmentPage />}
        />
        <Route path="/masters/members/enrolment-entry-list" element={<EnrollmentListPage />} />

        <Route path="/masters/members/self-chit-entry" element={<AddSelfChitPage />} />
        <Route path="/masters/members/self-chit-entry/:id/edit" element={<EditSelfChitPage />} />
        <Route path="/masters/members/self-chit-entry/:id/view" element={<ViewSelfChitPage />} />
        <Route path="/masters/members/self-chit-entry-list" element={<SelfChitListPage />} />

        <Route path="/masters/chit-group-management" element={<ChitGroupPage />} />
        <Route path="/masters/chit-group-management/add" element={<AddChitGroupPage />} />
        <Route path="/masters/chit-group-management/:id/edit" element={<EditChitGroupPage />} />
        <Route path="/masters/chit-group-management/:id/view" element={<ViewChitGroupPage />} />

        <Route path="/chit-group/pso-information" element={<PsoPage />} />
        <Route path="/chit-group/pso-information/add" element={<AddPsoPage />} />
        <Route path="/chit-group/pso-information/:id/edit" element={<EditPsoPage />} />
        <Route path="/chit-group/pso-information/:id/view" element={<ViewPsoPage />} />

        <Route path="/chit-group/fdr-information" element={<FdrPage />} />
        <Route path="/chit-group/fdr-information/add" element={<AddFdrPage />} />
        <Route path="/chit-group/fdr-information/:id/edit" element={<EditFdrPage />} />
        <Route path="/chit-group/fdr-information/:id/view" element={<ViewFdrPage />} />

        <Route path="/chit-group/group-commencement" element={<GroupCommencementPage />} />
        <Route path="/chit-group/group-commencement/add" element={<AddGroupCommencementPage />} />
        <Route
          path="/chit-group/group-commencement/:id/edit"
          element={<EditGroupCommencementPage />}
        />
        <Route
          path="/chit-group/group-commencement/:id/view"
          element={<ViewGroupCommencementPage />}
        />

        <Route path="/chit-group/group-subscribers" element={<GroupSubscriberPage />} />
        <Route path="/chit-group/group-subscribers/add" element={<AddGroupSubscriberPage />} />
        <Route
          path="/chit-group/group-subscribers/:id/edit"
          element={<EditGroupSubscriberPage />}
        />
        <Route
          path="/chit-group/group-subscribers/:id/view"
          element={<ViewGroupSubscriberPage />}
        />
        <Route
          path="/chit-group/group-account-statement"
          element={<GroupAccountStatementPage />}
        />

        <Route path="/masters/guarantor-management" element={<GuarantorPage />} />
        <Route path="/masters/guarantor-management/add" element={<AddGuarantorPage />} />
        <Route path="/masters/guarantor-management/:id/edit" element={<EditGuarantorPage />} />
        <Route path="/masters/guarantor-management/:id/view" element={<ViewGuarantorPage />} />

        <Route path="/masters/agent-management" element={<AgentPage />} />
        <Route path="/masters/agent-management/add" element={<AddAgentPage />} />
        <Route
          path="/masters/agent-management/opening-balance"
          element={<AgentOpeningBalancePage />}
        />
        <Route path="/masters/agent-management/:id/edit" element={<EditAgentPage />} />
        <Route path="/masters/agent-management/:id/view" element={<ViewAgentPage />} />

        <Route path="/masters/account-groups" element={<AccountGroupPage />} />
        <Route path="/masters/account-groups/add" element={<AddAccountGroupPage />} />
        <Route path="/masters/account-groups/:id/edit" element={<EditAccountGroupPage />} />
        <Route path="/masters/account-groups/:id/view" element={<ViewAccountGroupPage />} />

        <Route path="/masters/accounts" element={<AccountPage />} />
        <Route path="/masters/accounts/add" element={<AddAccountPage />} />
        <Route path="/masters/accounts/:id/edit" element={<EditAccountPage />} />
        <Route path="/masters/accounts/:id/view" element={<ViewAccountPage />} />

        <Route path="/masters/cost-categories" element={<CostCategoryPage />} />
        <Route path="/masters/cost-categories/add" element={<AddCostCategoryPage />} />
        <Route path="/masters/cost-categories/:id/edit" element={<EditCostCategoryPage />} />
        <Route path="/masters/cost-categories/:id/view" element={<ViewCostCategoryPage />} />

        <Route path="/masters/cost-centers" element={<CostCenterPage />} />
        <Route path="/masters/cost-centers/add" element={<AddCostCenterPage />} />
        <Route path="/masters/cost-centers/:id/edit" element={<EditCostCenterPage />} />
        <Route path="/masters/cost-centers/:id/view" element={<CostCenterProfilePage />} />

        <Route path="/masters/standard-narrations" element={<StandardNarrationPage />} />
        <Route path="/masters/standard-narrations/add" element={<AddStandardNarrationPage />} />
        <Route
          path="/masters/standard-narrations/:id/edit"
          element={<EditStandardNarrationPage />}
        />

        <Route path="/masters/transaction-types" element={<TransactionTypePage />} />
        <Route path="/masters/transaction-types/add" element={<AddTransactionTypePage />} />
        <Route path="/masters/transaction-types/:id/edit" element={<EditTransactionTypePage />} />

        <Route path="/masters/account-budgets" element={<AccountBudgetPage />} />
        <Route path="/masters/account-budgets/add" element={<AccountBudgetPage />} />
        <Route path="/masters/account-budgets/:budgetId/edit" element={<AccountBudgetPage />} />
        <Route path="/masters/account-budgets/:budgetId/view" element={<AccountBudgetPage />} />
        <Route path="/masters/accounts/account-tree" element={<AccountTreePage />} />

        <Route path="/masters/banks" element={<BankPage />} />
        <Route path="/masters/banks/add" element={<BankFormPage />} />
        <Route path="/masters/banks/:id/edit" element={<BankFormPage />} />
        <Route path="/masters/banks/:id/view" element={<BankFormPage />} />

        <Route path="/masters/tr-book-management" element={<TRBookPage />} />
        <Route path="/masters/tr-book-management/add" element={<AddTRBookPage />} />
        <Route
          path="/masters/tr-book-management/:id/register"
          element={<TRBookRegisterPage />}
        />

        <Route path="/masters/tr-book-entries" element={<TRBookEntryListPage />} />
        <Route path="/masters/tr-book-entries/new" element={<AddTRBookEntryPage />} />
        <Route path="/masters/tr-book-entries/:id/edit" element={<EditTRBookEntryPage />} />
        <Route path="/masters/tr-book-issues" element={<TRBookIssueListPage />} />
        <Route path="/masters/tr-book-issues/new" element={<AddTRBookIssuePage />} />
        <Route path="/masters/tr-book-issues/:id/edit" element={<EditTRBookIssuePage />} />

        <Route path="/suite-file-masters" element={<Navigate to="/suite-file-masters/overview" replace />} />
        <Route path="/suite-file-masters/overview" element={<SuiteFileMastersHubPage />} />
        <Route path="/suite-file-masters/courts" element={<CourtPage />} />
        <Route path="/suite-file-masters/courts/add" element={<AddCourtPage />} />
        <Route path="/suite-file-masters/courts/edit/:id" element={<EditCourtPage />} />
        <Route path="/suite-file-masters/courts/:id/edit" element={<EditCourtPage />} />
        <Route path="/suite-file-masters/courts/:id/view" element={<EditCourtPage />} />
        <Route path="/suite-file-masters/advocates" element={<AdvocatePage />} />
        <Route path="/suite-file-masters/advocates/add" element={<AddAdvocatePage />} />
        <Route path="/suite-file-masters/advocates/edit/:id" element={<EditAdvocatePage />} />
        <Route path="/suite-file-masters/advocates/:id/edit" element={<EditAdvocatePage />} />
        <Route path="/suite-file-masters/advocates/:id/view" element={<EditAdvocatePage />} />
        <Route path="/suite-file-masters/suit-causes" element={<SuitCausePage />} />
        <Route path="/suite-file-masters/suit-causes/add" element={<AddSuitCausePage />} />
        <Route path="/suite-file-masters/suit-causes/edit/:id" element={<EditSuitCausePage />} />
        <Route path="/suite-file-masters/suit-causes/:id/edit" element={<EditSuitCausePage />} />
        <Route path="/suite-file-masters/suit-causes/:id/view" element={<EditSuitCausePage />} />
        <Route path="/suite-file-masters/legal-handovers" element={<LegalHandoverPage />} />
        <Route path="/suite-file-masters/legal-handovers/add" element={<AddLegalHandoverPage />} />
        <Route
          path="/suite-file-masters/legal-handovers/edit/:id"
          element={<EditLegalHandoverPage />}
        />
        <Route
          path="/suite-file-masters/legal-handovers/:id/edit"
          element={<EditLegalHandoverPage />}
        />
        <Route
          path="/suite-file-masters/legal-handovers/:id/view"
          element={<EditLegalHandoverPage />}
        />
        <Route path="/suite-file-masters/suit-files" element={<SuitFilePage />} />
        <Route path="/suite-file-masters/suit-files/add" element={<AddSuitFilePage />} />
        <Route path="/suite-file-masters/suit-files/edit/:id" element={<EditSuitFilePage />} />
        <Route path="/suite-file-masters/suit-files/:id/edit" element={<EditSuitFilePage />} />
        <Route path="/suite-file-masters/suit-files/:id/view" element={<EditSuitFilePage />} />

        <Route path="/places/countries" element={<CountryPage />} />
        <Route path="/places/countries/add" element={<AddCountryPage />} />
        <Route path="/places/countries/edit/:id" element={<EditCountryPage />} />
        <Route path="/places/countries/:id/edit" element={<EditCountryPage />} />
        <Route path="/places/countries/:id/view" element={<EditCountryPage />} />
        <Route path="/places/states" element={<StatePage />} />
        <Route path="/places/states/add" element={<AddStatePage />} />
        <Route path="/places/states/edit/:id" element={<EditStatePage />} />
        <Route path="/places/states/:id/edit" element={<EditStatePage />} />
        <Route path="/places/states/:id/view" element={<EditStatePage />} />
        <Route path="/places/districts" element={<DistrictPage />} />
        <Route path="/places/districts/add" element={<AddDistrictPage />} />
        <Route path="/places/districts/edit/:id" element={<EditDistrictPage />} />
        <Route path="/places/districts/:id/edit" element={<EditDistrictPage />} />
        <Route path="/places/districts/:id/view" element={<EditDistrictPage />} />
        <Route path="/places/cities" element={<CityPage />} />
        <Route path="/places/cities/add" element={<AddCityPage />} />
        <Route path="/places/cities/edit/:id" element={<EditCityPage />} />
        <Route path="/places/cities/:id/edit" element={<EditCityPage />} />
        <Route path="/places/cities/:id/view" element={<EditCityPage />} />
        <Route path="/places/routes" element={<PlaceRoutePage />} />
        <Route path="/places/routes/add" element={<AddPlaceRoutePage />} />
        <Route path="/places/routes/edit/:id" element={<EditPlaceRoutePage />} />
        <Route path="/places/routes/:id/edit" element={<EditPlaceRoutePage />} />
        <Route path="/places/routes/:id/view" element={<EditPlaceRoutePage />} />
        <Route path="/places/areas" element={<PlaceAreaPage />} />
        <Route path="/places/areas/add" element={<AddPlaceAreaPage />} />
        <Route path="/places/areas/edit/:id" element={<EditPlaceAreaPage />} />
        <Route path="/places/areas/:id/edit" element={<EditPlaceAreaPage />} />
        <Route path="/places/areas/:id/view" element={<EditPlaceAreaPage />} />
        <Route path="/places/banks" element={<PlaceBankPage />} />
        <Route path="/places/banks/add" element={<AddPlaceBankPage />} />
        <Route path="/places/banks/edit/:id" element={<EditPlaceBankPage />} />
        <Route path="/places/banks/:id/edit" element={<EditPlaceBankPage />} />
        <Route path="/places/banks/:id/view" element={<EditPlaceBankPage />} />

        <Route path="/subscriber/subscriber-list" element={<SubscriberListPage />} />
        <Route path="/subscriber/member-registration" element={<MemberRegistrationPage />} />
        <Route path="/subscriber/enrollment-management" element={<EnrollmentManagementPage />} />
        <Route path="/subscriber/self-chit-management" element={<SelfChitManagementPage />} />
        <Route path="/subscriber/subscriber-ledger" element={<SubscriberLedgerPage />} />
        <Route path="/subscriber/subscriber-account-copy" element={<SubscriberAccountCopyPage />} />
        <Route path="/subscriber/member-transfers" element={<MemberTransfersPage />} />
        <Route path="/subscriber/member-removal" element={<MemberRemovalPage />} />

        <Route path="/guarantor/guarantor-list" element={<GuarantorListPage />} />
        <Route path="/guarantor/guarantor-registration" element={<GuarantorRegistrationPage />} />
        <Route path="/guarantor/guarantor-search" element={<GuarantorSearchPage />} />
        <Route path="/guarantor/surety-forms" element={<SuretyFormsPage />} />
        <Route path="/guarantor/surety-approval" element={<SuretyApprovalPage />} />
        <Route path="/guarantor/chit-pledge-information" element={<ChitPledgeInformationPage />} />

        <Route path="/settings/general-settings" element={<GeneralSettingsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/support/tickets" element={<SupportTicketsPage />} />
        <Route path="/support/tickets/new" element={<NewTicketPage />} />
        <Route path="/support/tickets/:id" element={<TicketDetailPage />} />
        <Route path="/settings/receipt-cancellation" element={<ReceiptCancellationPage />} />
        <Route
          path="/settings/receipt-cancellation/add"
          element={<CancelMemberReceiptFormPage />}
        />

        <Route
          path="/reports/enrolments/daily-enroll-report-register"
          element={<DailyEnrollmentRegisterPage />}
        />
        <Route
          path="/reports/enrolments/group-wise-member-register"
          element={<GroupWiseMemberRegisterPage />}
        />
        <Route
          path="/reports/enrolments/member-account-copy"
          element={<MemberAccountCopyPage />}
        />
        <Route
          path="/reports/enrolments/daily-member-account-copy"
          element={<DailyMemberAccountCopyPage />}
        />
        <Route
          path="/reports/enrolments/weekly-member-account-copy"
          element={<WeeklyMemberAccountCopyPage />}
        />
        <Route
          path="/reports/enrolments/collection-agent-member-list"
          element={<CollectionAgentMembersListPage />}
        />
        <Route
          path="/reports/enrolments/transfer-agent-member-list"
          element={<TransferMemberListPage />}
        />
        <Route
          path="/reports/enrolments/area-wise-member-list"
          element={<AreaWiseMemberListPage />}
        />
        <Route
          path="/reports/enrolments/company-investment-on-vacant-chits"
          element={<CompanyInvestmentVacantChitsPage />}
        />
        <Route
          path="/reports/enrolments/member-account-copy-inst-no-wise"
          element={<MemberAccountCopyInstWisePage />}
        />
        <Route
          path="/reports/collections/daily-collection-register"
          element={<DailyCollectionRegisterPage />}
        />
        <Route
          path="/reports/collections/day-to-day-register"
          element={<DayToDayCollectionRegisterPage />}
        />
        <Route
          path="/reports/collections/monthly-collection-analysis"
          element={<MonthlyCollectionAnalysisPage />}
        />
        <Route
          path="/reports/collections/collection-agent-wise"
          element={<CollectionAgentWisePage />}
        />
        <Route
          path="/reports/collections/group-wise-collection-statement"
          element={<GroupWiseCollectionStatementPage />}
        />
        <Route
          path="/reports/collections/obc-at-other-branch"
          element={<ObcOurAtOtherPage />}
        />
        <Route
          path="/reports/collections/obc-at-our-branch"
          element={<ObcOtherAtOurPage />}
        />
        <Route path="/reports/collections/dcr-summary" element={<DcrSummaryPage />} />
        <Route path="/reports/collections/dcr-new" element={<DcrNewPage />} />
        <Route
          path="/reports/collections/collection-month-wise"
          element={<CollectionMonthWisePage />}
        />
        <Route path="/reports/auctions/dividend-list" element={<DividendListPage />} />
        <Route path="/reports/auctions/bid-register-2" element={<BidRegister2Page />} />
        <Route path="/reports/auctions/sb-list" element={<SbListPage />} />
        <Route path="/reports/auctions/guarantors-list" element={<GuarantorsListPage />} />
        <Route
          path="/reports/auctions/group-wise-dividend-list-2"
          element={<GroupWiseDividendList2Page />}
        />
        <Route path="/reports/auctions/auction-chart" element={<AuctionChartPage />} />
        <Route
          path="/reports/auctions/fdr-release-statement"
          element={<FdrReleaseStatementPage />}
        />
        <Route
          path="/reports/auctions/minutes-filling-register"
          element={<MinutesFillingRegisterPage />}
        />
        <Route
          path="/reports/outstandings/group-wise-outstanding"
          element={<GroupWiseOutstandingPage />}
        />
        <Route
          path="/reports/outstandings/collection-agent-wise-outstanding"
          element={<CollectionAgentWiseOutstandingPage />}
        />
        <Route
          path="/reports/outstandings/self-chit-wise-outstanding"
          element={<SelfChitWiseOutstandingPage />}
        />
        <Route
          path="/reports/outstandings/group-wise-outstanding-month-wise"
          element={<GroupWiseOutstandingMonthWisePage />}
        />
        <Route
          path="/reports/outstandings/agent-wise-outstanding"
          element={<AgentWiseOutstandingPage />}
        />
        <Route
          path="/reports/outstandings/area-wise-outstanding"
          element={<AreaWiseOutstandingPage />}
        />
        <Route
          path="/reports/outstandings/collection-agent-wise-default-statement"
          element={<CollectionAgentDefaultStatementPage />}
        />
        <Route
          path="/reports/cheques/honored-cheque-register"
          element={<HonoredChequeRegisterPage />}
        />
        <Route
          path="/reports/cheques/cheque-return-statement"
          element={<ChequeReturnStatementPage />}
        />
        <Route
          path="/reports/cheques/bank-wise-dcr-register"
          element={<BankWiseDcrRegisterPage />}
        />
        <Route
          path="/reports/adjustments/bp-adjustment-register"
          element={<BpAdjustmentRegisterPage />}
        />
        <Route
          path="/reports/adjustments/agent-commission-adjustment-register"
          element={<AgentCommissionAdjustmentRegisterPage />}
        />
        <Route
          path="/reports/adjustments/transfer-adjustments"
          element={<TransferAdjustmentsPage />}
        />
        <Route
          path="/reports/adjustments/removal-adjustments-register"
          element={<RemovalAdjustmentRegisterPage />}
        />
        <Route
          path="/reports/removal-members/removal-member-list"
          element={<RemovalMemberListPage />}
        />
        <Route
          path="/reports/removal-members/removal-member-account-copy"
          element={<RemovalMemberAccountCopyPage />}
        />
        <Route
          path="/reports/removal-members/reallotment-register"
          element={<ReallotmentRegisterPage />}
        />
        <Route
          path="/reports/notices/first-auction-letter"
          element={<FirstAuctionLetterPage />}
        />
        <Route path="/reports/notices/no-auction-letter" element={<NoAuctionLetterPage />} />
        <Route
          path="/reports/notices/open-auction-letter"
          element={<OpenAuctionLetterPage />}
        />
        <Route path="/reports/notices/year-ending-notice" element={<YearEndingNoticePage />} />
        <Route
          path="/reports/notices/cheque-return-letter"
          element={<ChequeReturnLetterPage />}
        />
        <Route path="/reports/notices/ucpl" element={<UcplLetterPage />} />
        <Route path="/reports/notices/prl" element={<PrlLetterPage />} />
        <Route path="/reports/notices/prlg" element={<PrlgLetterPage />} />
        <Route path="/reports/notices/mrcl" element={<MrclLetterPage />} />
        <Route
          path="/reports/notices/final-reminder-notice"
          element={<FinalReminderNoticePage />}
        />
        <Route path="/reports/notices/legal-notice" element={<LegalNoticePage />} />
        <Route path="/reports/notices/specimen-a" element={<SpecimenAPage />} />
        <Route path="/reports/notices/specimen-b" element={<SpecimenBPage />} />
        <Route
          path="/reports/notices/notices-issued-summary"
          element={<NoticesIssuedSummaryPage />}
        />
        <Route
          path="/reports/notices/notices-issued-register"
          element={<NoticesIssuedRegisterPage />}
        />
        <Route path="/reports/payments/bid-payment" element={<BidPaymentReportPage />} />
        <Route
          path="/reports/payments/bid-payment-register-ii"
          element={<BidPaymentRegisterIIPage />}
        />
        <Route
          path="/reports/payments/bid-payable-outstanding"
          element={<BidPayableOutstandingPage />}
        />
        <Route
          path="/reports/payments/removal-members-payable-register"
          element={<RemovalMembersPayableRegisterPage />}
        />
        <Route
          path="/reports/agents/agent-commission-payable-register"
          element={<AgentCommissionPayableRegisterPage />}
        />
        <Route
          path="/reports/agents/agent-wise-enroll-register"
          element={<AgentWiseEnrollRegisterPage />}
        />
        <Route
          path="/reports/agents/agent-ledger-summary"
          element={<AgentLedgerSummaryPage />}
        />
        <Route
          path="/reports/agents/business-agent-report"
          element={<BusinessAgentReportPage />}
        />
        <Route path="/reports/accounts/balance-sheet" element={<BalanceSheetPage />} />
        <Route
          path="/reports/accounts/vertical-balance-sheet"
          element={<VerticalBalanceSheetPage />}
        />
        <Route path="/reports/accounts/profit-and-loss" element={<ProfitAndLossPage />} />
        <Route path="/reports/accounts/trial-balance" element={<TrialBalancePage />} />
        <Route path="/reports/accounts/petty-cash-ledger" element={<PettyCashLedgerPage />} />
        <Route path="/reports/accounts/cash-book" element={<CashBookPage />} />
        <Route path="/reports/accounts/day-book" element={<DayBookPage />} />
        <Route path="/reports/accounts/petty-cash-book" element={<PettyCashBookPage />} />
        <Route path="/reports/accounts/bank-book" element={<BankBookPage />} />
        <Route path="/reports/accounts/jv-register" element={<JvRegisterPage />} />
        <Route path="/reports/accounts/brs" element={<BrsPage />} />
        <Route
          path="/reports/new-reports/member-wise-outstanding"
          element={<MemberWiseOutstandingPage />}
        />
        <Route
          path="/reports/new-reports/collection-agent-summary"
          element={<CollectionAgentSummaryPage />}
        />
        <Route path="/reports/new-reports/persons-report" element={<PersonsReportPage />} />
        <Route
          path="/reports/new-reports/subscriber-wise-daily-account-copy"
          element={<SubscriberWiseDailyAccountCopyPage />}
        />
        <Route
          path="/reports/new-reports/subscribers-wise-daily-member-account-copy"
          element={<SubscriberWiseDailyAccountCopyPage />}
        />
        <Route
          path="/reports/new-reports/advance-receipt-collection-register"
          element={<AdvanceReceiptCollectionRegisterPage />}
        />
        <Route
          path="/reports/new-reports/advance-receipt-collection-adjustments"
          element={<AdvanceReceiptCollectionAdjustmentsPage />}
        />
        <Route
          path="/reports/new-reports/advance-receipt-collection-and-adjustment"
          element={<AdvanceReceiptCollectionAdjustmentsPage />}
        />

        <Route
          path="/consolidation/group-wise-consolidation-report"
          element={<GroupWiseConsolidationReportPage />}
        />
        <Route path="/consolidation/group-wise-consolidation-for-sb" element={<GroupWiseConsolidationSbPage />} />
        <Route path="/consolidation/group-wise-consolidation-for-sf" element={<GroupWiseConsolidationSfPage />} />
        <Route path="/consolidation/group-wise-consolidation-for-nps" element={<GroupWiseConsolidationNpsPage />} />
        <Route path="/consolidation/group-wise-consolidation-for-ps" element={<GroupWiseConsolidationPsPage />} />
        <Route path="/consolidation/groupwise-trailbalance" element={<GroupWiseTrialBalancePage />} />
        <Route path="/consolidation/collection-report" element={<ConsolidationCollectionReportPage />} />
        <Route path="/consolidation/day-to-day-collection" element={<DayToDayCollectionPage />} />
        <Route
          path="/consolidation/group-wise-recovery-analysis"
          element={<GroupWiseRecoveryAnalysisPage />}
        />
        <Route
          path="/consolidation/newly-commenced-auction-turnover"
          element={<NewlyCommencedAuctionTurnoverPage />}
        />

        <Route
          path="/transactions/members/member-receipt-entry-list"
          element={<MemberReceiptListPage />}
        />
        <Route
          path="/transactions/members/member-receipt-entry"
          element={<MemberReceiptFormPage />}
        />
        <Route
          path="/transactions/members/member-receipt-entry/:id/edit"
          element={<MemberReceiptFormPage />}
        />
        <Route
          path="/transactions/members/daily-receipt-entry-list"
          element={<DailyReceiptListPage />}
        />
        <Route path="/transactions/members/daily-receipt-entry" element={<DailyReceiptFormPage />} />
        <Route
          path="/transactions/members/daily-receipt-entry/:id/edit"
          element={<DailyReceiptFormPage />}
        />
        <Route
          path="/transactions/members/daily-adj-receipt-entry-list"
          element={<DailyAdjReceiptListPage />}
        />
        <Route
          path="/transactions/members/daily-adj-receipt-entry"
          element={<DailyAdjReceiptFormPage />}
        />
        <Route
          path="/transactions/members/daily-adj-receipt-entry/:id/edit"
          element={<DailyAdjReceiptFormPage />}
        />
        <Route
          path="/transactions/members/self-chit-receipt-entry-list"
          element={<SelfChitReceiptListPage />}
        />
        <Route
          path="/transactions/members/self-chit-receipt-entry"
          element={<SelfChitReceiptFormPage />}
        />
        <Route
          path="/transactions/members/self-chit-receipt-entry/:id/edit"
          element={<SelfChitReceiptFormPage />}
        />
        <Route
          path="/transactions/members/weekly-receipt-entry-list"
          element={<WeeklyReceiptListPage />}
        />
        <Route
          path="/transactions/members/weekly-receipt-entry"
          element={<WeeklyReceiptFormPage />}
        />
        <Route
          path="/transactions/members/weekly-receipt-entry/:id/edit"
          element={<WeeklyReceiptFormPage />}
        />
        <Route
          path="/transactions/members/advance-receipt-entry-list"
          element={<AdvanceReceiptListPage />}
        />
        <Route
          path="/transactions/members/advance-receipt-entry"
          element={<AdvanceReceiptFormPage />}
        />
        <Route
          path="/transactions/members/advance-receipt-entry/:id/edit"
          element={<AdvanceReceiptFormPage />}
        />
        <Route
          path="/transactions/members/subscription-refund-entry-list"
          element={<SubscriptionRefundListPage />}
        />
        <Route
          path="/transactions/members/subscription-refund-entry"
          element={<SubscriptionRefundFormPage />}
        />
        <Route
          path="/transactions/members/subscription-refund-entry/:id/edit"
          element={<SubscriptionRefundFormPage />}
        />
        <Route
          path="/transactions/members/payments-to-sub-ref-entry-list"
          element={<SubRefPaymentListPage />}
        />
        <Route
          path="/transactions/members/payments-to-sub-ref-entry"
          element={<SubRefPaymentFormPage />}
        />
        <Route
          path="/transactions/members/payments-to-sub-ref-entry/:id/edit"
          element={<SubRefPaymentFormPage />}
        />
        <Route
          path="/transactions/members/received-cheques-list"
          element={<ReceivedChequeListPage />}
        />
        <Route
          path="/transactions/members/received-cheques"
          element={<ReceivedChequeFormPage />}
        />
        <Route
          path="/transactions/members/issued-cheques-list"
          element={<IssuedChequeListPage />}
        />
        <Route
          path="/transactions/members/issued-cheques"
          element={<IssuedChequeFormPage />}
        />
        <Route
          path="/transactions/members/issued-cheques/:id/edit"
          element={<IssuedChequeFormPage />}
        />
        <Route
          path="/transactions/members/bid-offer-letter-entry-list"
          element={<BidOfferLetterListPage />}
        />
        <Route
          path="/transactions/members/bid-offer-letter-entry"
          element={<BidOfferLetterFormPage />}
        />
        <Route
          path="/transactions/members/bid-offer-letter-entry/:id/edit"
          element={<BidOfferLetterFormPage />}
        />
        <Route
          path="/transactions/members/auction-entry-list"
          element={<AuctionEntryListPage />}
        />
        <Route path="/transactions/members/auction-entry" element={<AuctionEntryFormPage />} />
        <Route
          path="/transactions/members/auction-entry/:id/edit"
          element={<AuctionEntryFormPage />}
        />
        <Route
          path="/transactions/members/bid-payment-entry-list"
          element={<BidPaymentListPage />}
        />
        <Route path="/transactions/members/bid-payment-entry" element={<BidPaymentFormPage />} />
        <Route
          path="/transactions/members/bid-payment-entry/:id/edit"
          element={<BidPaymentFormPage />}
        />
        <Route
          path="/transactions/members/member-removal-entry-list"
          element={<MemberRemovalListPage />}
        />
        <Route
          path="/transactions/members/member-removal-entry"
          element={<MemberRemovalFormPage />}
        />
        <Route
          path="/transactions/members/member-removal-entry/:id/edit"
          element={<MemberRemovalFormPage />}
        />
        <Route
          path="/transactions/members/member-transfer-entry-list"
          element={<MemberTransferListPage />}
        />
        <Route
          path="/transactions/members/member-transfer-entry"
          element={<MemberTransferFormPage />}
        />
        <Route
          path="/transactions/members/member-transfer-entry/:id/edit"
          element={<MemberTransferFormPage />}
        />
        <Route
          path="/transactions/members/payments-to-member-removal-entry-list"
          element={<RemovalPaymentListPage />}
        />
        <Route
          path="/transactions/members/payments-to-member-removal-entry"
          element={<RemovalPaymentFormPage />}
        />
        <Route
          path="/transactions/members/payments-to-member-removal-entry/:id/edit"
          element={<RemovalPaymentFormPage />}
        />
        <Route
          path="/transactions/members/bad-debit-declaration-entry-list"
          element={<BadDebitDeclarationListPage />}
        />
        <Route
          path="/transactions/members/bad-debit-declaration-entry"
          element={<BadDebitDeclarationFormPage />}
        />
        <Route
          path="/transactions/members/bad-debit-declaration-entry/:id/edit"
          element={<BadDebitDeclarationFormPage />}
        />
        <Route
          path="/transactions/members/bid-advance-entry-list"
          element={<BidAdvanceListPage />}
        />
        <Route path="/transactions/members/bid-advance-entry" element={<BidAdvanceFormPage />} />
        <Route
          path="/transactions/members/bid-advance-entry/:id/edit"
          element={<BidAdvanceFormPage />}
        />
        <Route
          path="/transactions/members/credit-balance-return-entry-list"
          element={<CreditBalanceReturnListPage />}
        />
        <Route
          path="/transactions/members/credit-balance-return-entry"
          element={<CreditBalanceReturnFormPage />}
        />
        <Route
          path="/transactions/members/credit-balance-return-entry/:id/edit"
          element={<CreditBalanceReturnFormPage />}
        />
        <Route
          path="/transactions/members/re-allotment-entry-list"
          element={<ReallotmentListPage />}
        />
        <Route
          path="/transactions/members/re-allotment-entry"
          element={<ReallotmentFormPage />}
        />
        <Route
          path="/transactions/members/re-allotment-entry/:id/edit"
          element={<ReallotmentFormPage />}
        />
        <Route
          path="/transactions/members/penalties-entry-list"
          element={<PenaltyListPage />}
        />
        <Route path="/transactions/members/penalties-entry" element={<PenaltyFormPage />} />
        <Route
          path="/transactions/members/penalties-entry/:id/edit"
          element={<PenaltyFormPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-issue-entry-list"
          element={<SuretyFormIssueListPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-issue-entry"
          element={<SuretyFormIssueFormPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-issue-entry/:id/edit"
          element={<SuretyFormIssueFormPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-submission-entry-list"
          element={<SuretyFormSubmissionListPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-submission-entry"
          element={<SuretyFormSubmissionFormPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-submission-entry/:id/edit"
          element={<SuretyFormSubmissionFormPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-approval-entry-list"
          element={<SuretyFormApprovalListPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-approval-entry"
          element={<SuretyFormApprovalFormPage />}
        />
        <Route
          path="/transactions/guarantors/surety-forms-approval-entry/:id/edit"
          element={<SuretyFormApprovalFormPage />}
        />
        <Route
          path="/transactions/guarantors/chit-pledge-information-entry-list"
          element={<ChitPledgeListPage />}
        />
        <Route
          path="/transactions/guarantors/chit-pledge-information-entry"
          element={<ChitPledgeFormPage />}
        />
        <Route
          path="/transactions/guarantors/chit-pledge-information-entry/:id/edit"
          element={<ChitPledgeFormPage />}
        />
        <Route
          path="/transactions/agents/agent-commission-bill-entry-list"
          element={<AgentCommissionBillListPage />}
        />
        <Route
          path="/transactions/agents/agent-commission-bill-entry"
          element={<AgentCommissionBillFormPage />}
        />
        <Route
          path="/transactions/agents/agent-commission-bill-entry/:id/edit"
          element={<AgentCommissionBillFormPage />}
        />
        <Route
          path="/transactions/agents/agent-commission-payment-entry-list"
          element={<AgentCommissionPaymentListPage />}
        />
        <Route
          path="/transactions/agents/agent-commission-payment-entry"
          element={<AgentCommissionPaymentFormPage />}
        />
        <Route
          path="/transactions/agents/agent-commission-payment-entry/:id/edit"
          element={<AgentCommissionPaymentFormPage />}
        />
        <Route
          path="/transactions/agents/agent-advance-payment-entry-list"
          element={<AgentAdvancePaymentListPage />}
        />
        <Route
          path="/transactions/agents/agent-advance-payment-entry"
          element={<AgentAdvancePaymentFormPage />}
        />
        <Route
          path="/transactions/agents/agent-advance-payment-entry/:id/edit"
          element={<AgentAdvancePaymentFormPage />}
        />
        <Route
          path="/transactions/accounts/cash-receipts-list"
          element={<CashReceiptListPage />}
        />
        <Route path="/transactions/accounts/cash-receipts" element={<CashReceiptFormPage />} />
        <Route
          path="/transactions/accounts/cash-receipts/:id/edit"
          element={<CashReceiptFormPage />}
        />
        <Route
          path="/transactions/accounts/cash-payments-list"
          element={<CashPaymentListPage />}
        />
        <Route path="/transactions/accounts/cash-payments" element={<CashPaymentFormPage />} />
        <Route
          path="/transactions/accounts/cash-payments/:id/edit"
          element={<CashPaymentFormPage />}
        />
        <Route
          path="/transactions/accounts/petty-cash-receipts-list"
          element={<PettyCashReceiptListPage />}
        />
        <Route
          path="/transactions/accounts/petty-cash-receipts"
          element={<PettyCashReceiptFormPage />}
        />
        <Route
          path="/transactions/accounts/petty-cash-receipts/:id/edit"
          element={<PettyCashReceiptFormPage />}
        />
        <Route
          path="/transactions/accounts/petty-cash-payments-list"
          element={<PettyCashPaymentListPage />}
        />
        <Route
          path="/transactions/accounts/petty-cash-payments"
          element={<PettyCashPaymentFormPage />}
        />
        <Route
          path="/transactions/accounts/petty-cash-payments/:id/edit"
          element={<PettyCashPaymentFormPage />}
        />
        <Route
          path="/transactions/accounts/bank-deposit-entry-list"
          element={<BankDepositListPage />}
        />
        <Route
          path="/transactions/accounts/bank-deposit-entry"
          element={<BankDepositFormPage />}
        />
        <Route
          path="/transactions/accounts/bank-deposit-entry/:id/edit"
          element={<BankDepositFormPage />}
        />
        <Route
          path="/transactions/accounts/bank-payments-list"
          element={<BankPaymentListPage />}
        />
        <Route path="/transactions/accounts/bank-payments" element={<BankPaymentFormPage />} />
        <Route
          path="/transactions/accounts/bank-payments/:id/edit"
          element={<BankPaymentFormPage />}
        />
        <Route
          path="/transactions/accounts/journal-voucher-list"
          element={<JournalVoucherListPage />}
        />
        <Route
          path="/transactions/accounts/journal-voucher"
          element={<JournalVoucherFormPage />}
        />
        <Route
          path="/transactions/accounts/journal-voucher/:id/edit"
          element={<JournalVoucherFormPage />}
        />
        <Route
          path="/transactions/suite-file/suite-file-expenses-entry-list"
          element={<SuitFileExpenseListPage />}
        />
        <Route
          path="/transactions/suite-file/suite-file-expenses-entry"
          element={<SuitFileExpenseFormPage />}
        />
        <Route
          path="/transactions/suite-file/suite-file-expenses-entry/:id/edit"
          element={<SuitFileExpenseFormPage />}
        />
        <Route
          path="/transactions/suite-file/court-dairy-entry-list"
          element={<CourtDairyListPage />}
        />
        <Route
          path="/transactions/suite-file/court-dairy-entry"
          element={<CourtDairyFormPage />}
        />
        <Route
          path="/transactions/suite-file/court-dairy-entry/:id/edit"
          element={<CourtDairyFormPage />}
        />
        <Route
          path="/transactions/suite-file/decree-details-entry-list"
          element={<SuitFileDecreeListPage />}
        />
        <Route
          path="/transactions/suite-file/decree-details-entry"
          element={<SuitFileDecreeFormPage />}
        />
        <Route
          path="/transactions/suite-file/decree-details-entry/:id/edit"
          element={<SuitFileDecreeFormPage />}
        />
        <Route
          path="/transactions/suite-file/ep-declaration-entry-list"
          element={<SuitFileEpDeclarationListPage />}
        />
        <Route
          path="/transactions/suite-file/ep-declaration-entry"
          element={<SuitFileEpDeclarationFormPage />}
        />
        <Route
          path="/transactions/suite-file/ep-declaration-entry/:id/edit"
          element={<SuitFileEpDeclarationFormPage />}
        />
        <Route
          path="/transactions/suite-file/ep-attachments-entry-list"
          element={<SuitFileEpAttachmentListPage />}
        />
        <Route
          path="/transactions/suite-file/ep-attachments-entry"
          element={<SuitFileEpAttachmentFormPage />}
        />
        <Route
          path="/transactions/suite-file/ep-attachments-entry/:id/edit"
          element={<SuitFileEpAttachmentFormPage />}
        />
        <Route
          path="/transactions/suite-file/suite-file-settlement-entry-list"
          element={<SuitFileSettlementListPage />}
        />
        <Route
          path="/transactions/suite-file/suite-file-settlement-entry"
          element={<SuitFileSettlementFormPage />}
        />
        <Route
          path="/transactions/suite-file/suite-file-settlement-entry/:id/edit"
          element={<SuitFileSettlementFormPage />}
        />
        <Route
          path="/transactions/suite-file/ep-closing-entry-list"
          element={<SuitFileEpClosingListPage />}
        />
        <Route
          path="/transactions/suite-file/ep-closing-entry"
          element={<SuitFileEpClosingFormPage />}
        />
        <Route
          path="/transactions/suite-file/ep-closing-entry/:id/edit"
          element={<SuitFileEpClosingFormPage />}
        />
        <Route
          path="/transactions/suite-file/suite-filed-receipt-entry-list"
          element={<SuitFileReceiptListPage />}
        />
        <Route
          path="/transactions/suite-file/suite-filed-receipt-entry"
          element={<SuitFileReceiptFormPage />}
        />
        <Route
          path="/transactions/suite-file/suite-filed-receipt-entry/:id/edit"
          element={<SuitFileReceiptFormPage />}
        />
        <Route path="/transactions/pos/download-file" element={<PosDownloadFilePage />} />
        <Route path="/transactions/pos/upload-file" element={<PosUploadFilePage />} />

        {/* Legacy redirects */}
        <Route
          path="/masters/suite-file-masters/*"
          element={<Navigate to="/suite-file-masters/overview" replace />}
        />
        <Route path="/masters/places/*" element={<Navigate to="/places/countries" replace />} />

        <Route path="/user-access/user-management" element={<UserManagementPage />} />
        <Route path="/user-access/user-management/add" element={<AddUserPage />} />
        <Route path="/user-access/user-management/:id/edit" element={<EditUserPage />} />
        <Route path="/user-access/role-management" element={<RolePage />} />
        <Route path="/user-access/role-management/add" element={<AddRolePage />} />
        <Route path="/user-access/role-management/:id/edit" element={<EditRolePage />} />
        <Route path="/user-access/user-access-control" element={<UserAccessControlPage />} />
        <Route path="/user-access/assign-user-rights" element={<AssignUserRightsPage />} />
        <Route path="/user-access/login-history" element={<LoginHistoryPage />} />
        <Route path="/user-access/audit-logs" element={<AuditLogsPage />} />
        <Route
          path="/user-access/role-permission-assignment"
          element={<Navigate to="/user-access/user-access-control" replace />}
        />

        {menuLeaves
          .filter((item) => !EXPLICIT_MENU_PATHS.has(item.path))
          .map((item) => (
            <Route key={item.path} path={item.path} element={pageElement(item.page)} />
          ))}

        <Route path="/masters/staffpage" element={<StaffPage />} />
        <Route path="/masters/staffpage/new" element={<AddStaffPage />} />
        <Route path="/masters/staffpage/:id/edit" element={<EditStaffPage />} />
        <Route path="/masters/staffpage/:id/view" element={<ViewStaffPage />} />
        <Route path="/hr/employee-information" element={<EmployeeRegisterPage />} />
        <Route path="/hr/employee-information/:id/edit" element={<EmployeeHrProfilePage />} />
        <Route path="/hr/attendance/attendance-entry" element={<AttendanceEntryPage />} />
        <Route path="/hr/attendance/attendance-list" element={<AttendanceListPage />} />
        <Route path="/hr/attendance/attendance-summary" element={<AttendanceSummaryPage />} />
        <Route path="/hr/leave-management/leave-type-entry" element={<LeaveTypeEntryPage />} />
        <Route path="/hr/leave-management/leave-type-list" element={<LeaveTypeListPage />} />
        <Route path="/hr/leave-management/leave-application" element={<LeaveApplicationPage />} />
        <Route path="/hr/leave-management/leave-application-list" element={<LeaveApplicationListPage />} />
        <Route path="/hr/leave-management/leave-approval" element={<LeaveApprovalPage />} />
        <Route path="/hr/leave-management/leave-register" element={<LeaveRegisterPage />} />
        <Route path="/hr/payroll/salary-structure" element={<SalaryStructurePage />} />
        <Route path="/hr/payroll/salary-structure-list" element={<SalaryStructureListPage />} />
        <Route path="/hr/payroll/salary-processing" element={<SalaryProcessingPage />} />
        <Route path="/hr/payroll/salary-processing-list" element={<SalaryProcessingListPage />} />
        <Route path="/hr/payroll/salary-payment" element={<SalaryPaymentPage />} />
        <Route path="/hr/payroll/salary-payment-list" element={<SalaryPaymentListPage />} />
        <Route path="/hr/payroll/payslip" element={<PayslipPage />} />
        <Route path="/hr/hr-reports/employee-report" element={<EmployeeReportPage />} />
        <Route path="/hr/hr-reports/attendance-report" element={<AttendanceReportPage />} />
        <Route path="/hr/hr-reports/leave-report" element={<LeaveReportPage />} />
        <Route path="/hr/hr-reports/salary-report" element={<SalaryReportPage />} />
        <Route path="/hr/employees/new" element={<AddStaffPage />} />
        <Route path="/hr/employee-information/new" element={<AddStaffPage />} />

        {/* Legacy path redirects — preserve bookmarks from previous menu */}
        <Route path="/master" element={<Navigate to="/masters/staffpage" replace />} />
        <Route path="/master/staff" element={<Navigate to="/masters/staffpage" replace />} />
        <Route
          path="/master/customer"
          element={<Navigate to="/masters/member-management" replace />}
        />
        <Route
          path="/master/branch"
          element={<Navigate to="/organization/branch-management" replace />}
        />
        <Route
          path="/master/role"
          element={<Navigate to="/user-access/role-management" replace />}
        />
        <Route path="/hr" element={<Navigate to="/hr/employee-information" replace />} />
        <Route path="/hr/employees" element={<Navigate to="/hr/employee-information" replace />} />
        <Route path="/hr/dashboard" element={<Navigate to="/dashboard/overview" replace />} />
        <Route path="/operation" element={<Navigate to="/dashboard/overview" replace />} />
        <Route path="/reports" element={<Navigate to="/reports/enrolments/daily-enroll-report-register" replace />} />
        <Route path="/mis/*" element={<Navigate to="/reports/enrolments/daily-enroll-report-register" replace />} />
        <Route path="/auction/*" element={<Navigate to="/transactions/members/auction-entry" replace />} />
        <Route path="/collection/*" element={<Navigate to="/transactions/members/member-receipt-entry" replace />} />
        <Route path="/transaction/*" element={<Navigate to="/transactions/members/member-receipt-entry" replace />} />
        <Route path="/financial/*" element={<Navigate to="/transactions/accounts/cash-receipts" replace />} />
        <Route path="/notices/*" element={<Navigate to="/reports/notices/first-auction-letter" replace />} />
        <Route path="/legal/*" element={<Navigate to="/transactions/suite-file/suite-file-expenses-entry" replace />} />
        <Route path="/organization/company-profile" element={<Navigate to="/settings/general-settings" replace />} />
        <Route path="/organization/area-management" element={<Navigate to="/places/areas" replace />} />
        <Route path="/organization/route-management" element={<Navigate to="/places/routes" replace />} />
        <Route path="/agent/*" element={<Navigate to="/masters/agent-management" replace />} />
        <Route path="/tr/*" element={<Navigate to="/masters/tr-book-management" replace />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard/overview" replace />} />
      <Route path="*" element={<Navigate to="/dashboard/overview" replace />} />
    </Routes>
  );
}
