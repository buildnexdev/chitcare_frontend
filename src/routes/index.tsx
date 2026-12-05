import { Navigate, Route, Routes } from 'react-router-dom';
import { menuLeaves } from '../constants/appMenu';
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';
import LoginPage from '../modules/auth/LoginPage';
import ModulePage from '../modules/common/ModulePage';
import DashboardPage from '../modules/dashboard/DashboardPage';
import AddEmployeePage from '../modules/hr/employee/AddEmployeePage';
import MemberPage from '../modules/members/MemberPage';
import AddMemberPage from '../modules/members/addMember/AddMemberPage';
import EditMemberPage from '../modules/members/editMember/EditMemberPage';
import ViewMemberPage from '../modules/members/viewMember/ViewMemberPage';
import StaffPage from '../modules/masters/StaffPage';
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
import AgentProfilePage from '../modules/agents/AgentProfilePage';
import AddAgentPage from '../modules/agents/addAgent/AddAgentPage';
import EditAgentPage from '../modules/agents/editAgent/EditAgentPage';
import AccountGroupPage from '../modules/account-groups/AccountGroupPage';
import AddAccountGroupPage from '../modules/account-groups/addAccountGroup/AddAccountGroupPage';
import AccountPage from '../modules/accounts/AccountPage';
import AddAccountPage from '../modules/accounts/addAccount/AddAccountPage';
import CostCategoryPage from '../modules/cost-categories/CostCategoryPage';
import AddCostCategoryPage from '../modules/cost-categories/addCostCategory/AddCostCategoryPage';
import CostCenterPage from '../modules/costCenters/CostCenterPage';
import AddCostCenterPage from '../modules/costCenters/addCostCenter/AddCostCenterPage';
import CostCenterProfilePage from '../modules/costCenters/CostCenterProfilePage';
import StandardNarrationPage from '../modules/standard-narrations/StandardNarrationPage';
import AddStandardNarrationPage from '../modules/standard-narrations/addStandardNarration/AddStandardNarrationPage';
import TransactionTypePage from '../modules/transaction-types/TransactionTypePage';
import AddTransactionTypePage from '../modules/transaction-types/addTransactionType/AddTransactionTypePage';
import AccountBudgetPage from '../modules/account-budgets/AccountBudgetPage';
import AddAccountBudgetPage from '../modules/account-budgets/addAccountBudget/AddAccountBudgetPage';
import BankPage from '../modules/banks/BankPage';
import AddBankPage from '../modules/banks/addBank/AddBankPage';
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
import RolePage from '../modules/roles/RolePage';
import AddRolePage from '../modules/roles/addRole/AddRolePage';
import AddUserPage from '../modules/users/addUser/AddUserPage';
import EditUserPage from '../modules/users/editUser/EditUserPage';
import GeneralSettingsPage from '../modules/settings/generalSettings/GeneralSettingsPage';
import AccountsPostingPage from '../modules/settings/accountsPosting/AccountsPostingPage';
import FooterConfigurationPage from '../modules/settings/footerConfiguration/FooterConfigurationPage';
import ReceiptCancellationPage from '../modules/settings/receiptCancellation/ReceiptCancellationPage';
import UserManagementPage from '../modules/userAccess/UserManagementPage';
import UserAccessControlPage from '../modules/userAccess/UserAccessControlPage';
import AssignUserRightsPage from '../modules/userAccess/AssignUserRightsPage';
import LoginHistoryPage from '../modules/userAccess/LoginHistoryPage';
import AuditLogsPage from '../modules/userAccess/AuditLogsPage';

const pageElement = (page: (typeof menuLeaves)[number]['page']) => {
  switch (page) {
    case 'dashboard':
      return <DashboardPage />;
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
      return <StaffPage />;
    case 'role':
      return <RolePage />;
    case 'customer':
      return <MemberPage />;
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
      return <GuarantorPage />;
    case 'agent':
      return <AgentPage />;
    case 'accountGroup':
      return <AccountGroupPage />;
    case 'account':
      return <AccountPage />;
    case 'costCategory':
      return <CostCategoryPage />;
    case 'costCenter':
      return <CostCenterPage />;
    case 'standardNarration':
      return <StandardNarrationPage />;
    case 'transactionType':
      return <TransactionTypePage />;
    case 'accountBudget':
      return <AccountBudgetPage />;
    case 'bank':
      return <BankPage />;
    case 'trBook':
      return <TRBookPage />;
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
    case 'generalSettings':
      return <GeneralSettingsPage />;
    case 'accountsPosting':
      return <AccountsPostingPage />;
    case 'footerConfiguration':
      return <FooterConfigurationPage />;
    case 'receiptCancellation':
      return <ReceiptCancellationPage />;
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

        {/* Concrete CRUD routes first so they win over menu placeholders */}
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

        <Route path="/masters/guarantor-management" element={<GuarantorPage />} />
        <Route path="/masters/guarantor-management/add" element={<AddGuarantorPage />} />
        <Route path="/masters/guarantor-management/:id/edit" element={<EditGuarantorPage />} />
        <Route path="/masters/guarantor-management/:id/view" element={<ViewGuarantorPage />} />

        <Route path="/masters/agent-management" element={<AgentPage />} />
        <Route path="/masters/agent-management/add" element={<AddAgentPage />} />
        <Route path="/masters/agent-management/:id/edit" element={<EditAgentPage />} />
        <Route path="/masters/agent-management/:id/view" element={<AgentProfilePage />} />

        <Route path="/masters/account-groups" element={<AccountGroupPage />} />
        <Route path="/masters/account-groups/add" element={<AddAccountGroupPage />} />

        <Route path="/masters/accounts" element={<AccountPage />} />
        <Route path="/masters/accounts/add" element={<AddAccountPage />} />

        <Route path="/masters/cost-categories" element={<CostCategoryPage />} />
        <Route path="/masters/cost-categories/add" element={<AddCostCategoryPage />} />

        <Route path="/masters/cost-centers" element={<CostCenterPage />} />
        <Route path="/masters/cost-centers/add" element={<AddCostCenterPage />} />
        <Route path="/masters/cost-centers/:id/view" element={<CostCenterProfilePage />} />

        <Route path="/masters/standard-narrations" element={<StandardNarrationPage />} />
        <Route path="/masters/standard-narrations/add" element={<AddStandardNarrationPage />} />

        <Route path="/masters/transaction-types" element={<TransactionTypePage />} />
        <Route path="/masters/transaction-types/add" element={<AddTransactionTypePage />} />

        <Route path="/masters/account-budgets" element={<AccountBudgetPage />} />
        <Route path="/masters/account-budgets/add" element={<AddAccountBudgetPage />} />

        <Route path="/masters/banks" element={<BankPage />} />
        <Route path="/masters/banks/add" element={<AddBankPage />} />

        <Route path="/masters/tr-book-management" element={<TRBookPage />} />
        <Route path="/masters/tr-book-management/add" element={<AddTRBookPage />} />
        <Route
          path="/masters/tr-book-management/:id/register"
          element={<TRBookRegisterPage />}
        />

        <Route path="/suite-file-masters" element={<Navigate to="/suite-file-masters/overview" replace />} />
        <Route path="/suite-file-masters/overview" element={<SuiteFileMastersHubPage />} />
        <Route path="/suite-file-masters/courts" element={<CourtPage />} />
        <Route path="/suite-file-masters/courts/add" element={<AddCourtPage />} />
        <Route path="/suite-file-masters/courts/edit/:id" element={<EditCourtPage />} />
        <Route path="/suite-file-masters/advocates" element={<AdvocatePage />} />
        <Route path="/suite-file-masters/advocates/add" element={<AddAdvocatePage />} />
        <Route path="/suite-file-masters/advocates/edit/:id" element={<EditAdvocatePage />} />
        <Route path="/suite-file-masters/suit-causes" element={<SuitCausePage />} />
        <Route path="/suite-file-masters/suit-causes/add" element={<AddSuitCausePage />} />
        <Route path="/suite-file-masters/suit-causes/edit/:id" element={<EditSuitCausePage />} />
        <Route path="/suite-file-masters/legal-handovers" element={<LegalHandoverPage />} />
        <Route path="/suite-file-masters/legal-handovers/add" element={<AddLegalHandoverPage />} />
        <Route
          path="/suite-file-masters/legal-handovers/edit/:id"
          element={<EditLegalHandoverPage />}
        />
        <Route path="/suite-file-masters/suit-files" element={<SuitFilePage />} />
        <Route path="/suite-file-masters/suit-files/add" element={<AddSuitFilePage />} />
        <Route path="/suite-file-masters/suit-files/edit/:id" element={<EditSuitFilePage />} />

        <Route path="/places/countries" element={<CountryPage />} />
        <Route path="/places/countries/add" element={<AddCountryPage />} />
        <Route path="/places/countries/edit/:id" element={<EditCountryPage />} />
        <Route path="/places/states" element={<StatePage />} />
        <Route path="/places/states/add" element={<AddStatePage />} />
        <Route path="/places/states/edit/:id" element={<EditStatePage />} />
        <Route path="/places/districts" element={<DistrictPage />} />
        <Route path="/places/districts/add" element={<AddDistrictPage />} />
        <Route path="/places/districts/edit/:id" element={<EditDistrictPage />} />
        <Route path="/places/cities" element={<CityPage />} />
        <Route path="/places/cities/add" element={<AddCityPage />} />
        <Route path="/places/cities/edit/:id" element={<EditCityPage />} />
        <Route path="/places/routes" element={<PlaceRoutePage />} />
        <Route path="/places/routes/add" element={<AddPlaceRoutePage />} />
        <Route path="/places/routes/edit/:id" element={<EditPlaceRoutePage />} />
        <Route path="/places/areas" element={<PlaceAreaPage />} />
        <Route path="/places/areas/add" element={<AddPlaceAreaPage />} />
        <Route path="/places/areas/edit/:id" element={<EditPlaceAreaPage />} />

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
        <Route path="/settings/accounts-posting" element={<AccountsPostingPage />} />
        <Route path="/settings/footer-configuration" element={<FooterConfigurationPage />} />
        <Route path="/settings/receipt-cancellation" element={<ReceiptCancellationPage />} />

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
        <Route path="/user-access/user-access-control" element={<UserAccessControlPage />} />
        <Route path="/user-access/assign-user-rights" element={<AssignUserRightsPage />} />
        <Route path="/user-access/login-history" element={<LoginHistoryPage />} />
        <Route path="/user-access/audit-logs" element={<AuditLogsPage />} />
        <Route
          path="/user-access/role-permission-assignment"
          element={<Navigate to="/user-access/user-access-control" replace />}
        />

        {menuLeaves
          .filter(
            (item) =>
              ![
                '/organization/department-management',
                '/organization/designation-management',
                '/organization/area-management',
                '/organization/route-management',
                '/organization/branch-wise-settings',
                '/masters/member-management',
                '/masters/chit-group-management',
                '/masters/chit-group-management/add',
                '/chit-group/pso-information',
                '/chit-group/fdr-information',
                '/chit-group/group-commencement',
                '/chit-group/group-subscribers',
                '/masters/guarantor-management',
                '/masters/agent-management',
                '/masters/account-groups',
                '/masters/accounts',
                '/masters/cost-categories',
                '/masters/cost-centers',
                '/masters/standard-narrations',
                '/masters/transaction-types',
                '/masters/account-budgets',
                '/masters/banks',
                '/masters/tr-book-management',
                '/suite-file-masters/overview',
                '/suite-file-masters/courts',
                '/suite-file-masters/advocates',
                '/suite-file-masters/suit-causes',
                '/suite-file-masters/legal-handovers',
                '/suite-file-masters/suit-files',
                '/places/countries',
                '/places/states',
                '/places/districts',
                '/places/cities',
                '/places/routes',
                '/places/areas',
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
                '/settings/accounts-posting',
                '/settings/footer-configuration',
                '/settings/receipt-cancellation',
                '/user-access/user-management',
                '/user-access/role-management',
                '/user-access/user-access-control',
                '/user-access/assign-user-rights',
                '/user-access/login-history',
                '/user-access/audit-logs',
                '/user-access/role-permission-assignment',
              ].includes(item.path)
          )
          .map((item) => (
            <Route key={item.path} path={item.path} element={pageElement(item.page)} />
          ))}

        <Route path="/hr/employees/new" element={<AddEmployeePage />} />
        <Route path="/hr/employee-information/new" element={<AddEmployeePage />} />
        <Route path="/masters/staff-management/new" element={<AddEmployeePage />} />

        <Route path="/master" element={<Navigate to="/masters/staff-management" replace />} />
        <Route path="/master/staff" element={<Navigate to="/masters/staff-management" replace />} />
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
        <Route path="/reports" element={<Navigate to="/mis/enrollment-reports" replace />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard/overview" replace />} />
      <Route path="*" element={<Navigate to="/dashboard/overview" replace />} />
    </Routes>
  );
}
