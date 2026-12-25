import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

const replacements = [
  ['uniqueCode={record?.stateCode ?? record.stateCode}', 'uniqueCode={record?.stateCode}'],
  ['uniqueCode={record?.routeCode ?? record.routeCode}', 'uniqueCode={record?.routeCode}'],
  ['uniqueCode={record?.districtCode ?? record.districtCode}', 'uniqueCode={record?.districtCode}'],
  ['uniqueCode={record?.countryCode ?? record.countryCode}', 'uniqueCode={record?.countryCode}'],
  ['uniqueCode={record?.cityCode ?? record.cityCode}', 'uniqueCode={record?.cityCode}'],
  ['uniqueCode={record?.bankCode ?? record.bankCode}', 'uniqueCode={record?.bankCode}'],
  ['uniqueCode={record?.areaCode ?? record.areaCode}', 'uniqueCode={record?.areaCode}'],
  ['uniqueCode={auditRecord?.branchCode ?? auditRecord.branchCode}', 'uniqueCode={auditRecord?.branchCode}'],
  ['uniqueCode={detail?.costCenterCode ?? detail.costCenterCode}', 'uniqueCode={detail?.costCenterCode}'],
  ['uniqueCode={detail?.categoryCode ?? detail.categoryCode}', 'uniqueCode={detail?.categoryCode}'],
  ['uniqueCode={detail?.accountCode ?? detail.accountCode}', 'uniqueCode={detail?.accountCode}'],
  ['uniqueCode={detail?.groupCode ?? detail.groupCode}', 'uniqueCode={detail?.groupCode}'],
];

const recordIds = {
  'modules/places/states/StateFormPage.tsx': 'recordId',
  'modules/places/routes/PlaceRouteFormPage.tsx': 'recordId',
  'modules/places/districts/DistrictFormPage.tsx': 'recordId',
  'modules/places/countries/CountryFormPage.tsx': 'recordId',
  'modules/places/cities/CityFormPage.tsx': 'recordId',
  'modules/places/banks/PlaceBankFormPage.tsx': 'recordId',
  'modules/places/areas/PlaceAreaFormPage.tsx': 'recordId',
  'modules/banks/BankFormPage.tsx': 'recordId',
  'modules/organization/branch/BranchFormPage.tsx': 'branchId',
  'modules/accounts/AccountFormPage.tsx': 'accountId',
  'modules/account-groups/AccountGroupFormPage.tsx': 'groupId',
  'modules/costCenters/CostCenterFormPage.tsx': 'costCenterId',
  'modules/cost-categories/CostCategoryFormPage.tsx': 'categoryId',
  'modules/transaction-types/TransactionTypeFormPage.tsx': 'transactionTypeId',
  'modules/standard-narrations/StandardNarrationFormPage.tsx': 'narrationId',
  'modules/suiteFileMasters/courts/CourtFormPage.tsx': 'courtId',
  'modules/suiteFileMasters/advocates/AdvocateFormPage.tsx': 'advocateId',
  'modules/suiteFileMasters/suitCauses/SuitCauseFormPage.tsx': 'suitCauseId',
  'modules/suiteFileMasters/suitFiles/SuitFileFormPage.tsx': 'suitFileId',
  'modules/suiteFileMasters/legalHandovers/LegalHandoverFormPage.tsx': 'handoverId',
};

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.tsx')) files.push(full);
  }
  return files;
}

for (const file of walk(src)) {
  let text = fs.readFileSync(file, 'utf8');
  let changed = false;
  for (const [from, to] of replacements) {
    if (text.includes(from)) {
      text = text.replaceAll(from, to);
      changed = true;
    }
  }
  if (changed) fs.writeFileSync(file, text);
}

for (const [relative, idExpr] of Object.entries(recordIds)) {
  const file = path.join(src, relative);
  let text = fs.readFileSync(file, 'utf8');
  if (!text.includes('codeRecordId=')) {
    text = text.replace(/codeEntity="([^"]+)"/, `codeEntity="$1"\n      codeRecordId={${idExpr}}`);
    fs.writeFileSync(file, text);
  }
  console.log(relative, text.includes('codeRecordId=') ? 'ok' : 'missing');
}
