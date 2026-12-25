import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

const fieldByEntity = {
  transactionType: 'transactionTypeCode',
  suitFile: 'suitFileCode',
  suitCause: 'suitCauseCode',
  legalHandover: 'handoverReference',
  court: 'courtCode',
  advocate: 'advocateCode',
  narration: 'narrationCode',
  state: 'stateCode',
  placeRoute: 'routeCode',
  district: 'districtCode',
  country: 'countryCode',
  city: 'cityCode',
  placeBank: 'bankCode',
  placeArea: 'areaCode',
  branch: 'branchCode',
  costCenter: 'costCenterCode',
  costCategory: 'categoryCode',
  bank: 'bankCode',
  account: 'accountCode',
  accountGroup: 'groupCode',
  trBook: 'trBookCode',
  budget: 'budgetCode',
};

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.tsx')) files.push(full);
  }
  return files;
}

for (const file of walk(root)) {
  let text = fs.readFileSync(file, 'utf8');
  if (!text.includes('codeEntity=') && !text.includes('uniqueCodeLabel=')) continue;

  text = text.replace(/<MasterFormShell\r?codeEntity=/g, '<MasterFormShell\n      codeEntity=');
  text = text.replace(/<MasterFormShell\r?uniqueCodeLabel=/g, '<MasterFormShell\n      uniqueCodeLabel=');
  text = text.replace(/\n\s+\n(\s+icon=)/g, '\n$1');

  const entityMatch = text.match(/codeEntity="([^"]+)"/);
  const entity = entityMatch?.[1];
  const field = entity ? fieldByEntity[entity] : null;
  if (field && text.includes('uniqueCode={undefined}')) {
    const holder = text.includes('const { recordId, isEdit, readOnly, record,')
      ? 'record'
      : text.includes('const [record,')
        ? 'record'
        : text.includes('const [detail,')
          ? 'detail'
          : text.includes('auditRecord')
            ? 'auditRecord'
            : text.includes('const [initialValues,')
              ? 'initialValues'
              : null;
    if (holder) {
      text = text.replace('uniqueCode={undefined}', `uniqueCode={${holder}?.${field} ?? ${holder}.${field}}`);
      if (holder === 'initialValues') {
        text = text.replace(
          `uniqueCode={initialValues?.${field} ?? initialValues.${field}}`,
          `uniqueCode={initialValues.${field}}`
        );
      }
    }
  }

  fs.writeFileSync(file, text);
  console.log('fixed', path.relative(root, file));
}
