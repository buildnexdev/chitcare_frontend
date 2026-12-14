/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the employee form defaults for the hr employee.
 */
/*
 * This function is used to define the EducationItem type.
*/
export type EducationItem = {
  highestQualification: string;
  degreeCourseName: string;
  specialization: string;
  institutionName: string;
  universityBoard: string;
  yearOfPassing: string;
  percentageCgpa: string;
  educationType: string;
  certificateFile: File | null;
};

/*
 * This function is used to define the ExperienceItem type.
*/
export type ExperienceItem = {
  isFresher: boolean;
  previousCompanyName: string;
  previousDesignation: string;
  previousDepartment: string;
  employmentType: string;
  joiningDate: string;
  relievingDate: string;
  previousSalary: string;
  lastDrawnSalary: string;
  totalExperience: string;
  reasonForLeaving: string;
  previousCompanyHrName: string;
  previousCompanyContact: string;
  experienceLetterFile: File | null;
  relievingLetterFile: File | null;
};

/*
 * This function is used to define the DocumentItem type.
*/
export type DocumentItem = {
  documentName: string;
  documentType: string;
  documentNumber: string;
  file: File | null;
  uploadDate: string;
  expiryDate: string;
  verificationStatus: string;
  remarks: string;
};

/*
 * This function is used to define the EmployeeFormValues type.
*/
export type EmployeeFormValues = {
  personal: {
    employeePhoto: File | null;
    firstName: string;
    middleName: string;
    lastName: string;
    fatherName: string;
    motherName: string;
    dateOfBirth: string;
    gender: string;
    maritalStatus: string;
    bloodGroup: string;
    phoneNumber: string;
    alternatePhoneNumber: string;
    emailID: string;
    personalEmailID: string;
    addressLine1: string;
    addressLine2: string;
    country: string;
    state: string;
    district: string;
    city: string;
    pincode: string;
    emergencyContactName: string;
    emergencyContactNumber: string;
    relationship: string;
  };
  education: EducationItem[];
  experienceType: 'Fresher' | 'Experienced';
  experience: ExperienceItem[];
  official: {
    employeeID: string;
    companyName: string;
    branch: string;
    department: string;
    designation: string;
    reportingManagerID: string;
    employmentType: string;
    joiningDate: string;
    probationPeriod: string;
    confirmationDate: string;
    workLocation: string;
    shiftName: string;
    weeklyOff: string;
    employeeStatus: string;
    loginUsername: string;
    loginEmail: string;
    rolePermissions: string;
    basicSalary: string;
    hra: string;
    allowances: string;
    pfDeduction: string;
    esiDeduction: string;
    otherDeductions: string;
    salaryPaymentMode: string;
    salaryEffectiveDate: string;
  };
  kyc: {
    aadhaarNumber: string;
    panNumber: string;
    voterId: string;
    passportNumber: string;
    drivingLicenceNumber: string;
    aadhaarVerificationStatus: string;
    panVerificationStatus: string;
    kycVerifiedBy: string;
    kycVerifiedDate: string;
  };
  documents: DocumentItem[];
};

/*
 * This function is used to define the emptyEducation type.
*/
export const emptyEducation = (): EducationItem => ({
  highestQualification: '',
  degreeCourseName: '',
  specialization: '',
  institutionName: '',
  universityBoard: '',
  yearOfPassing: '',
  percentageCgpa: '',
  educationType: '',
  certificateFile: null,
});

/*
 * This function is used to define the emptyExperience type.
*/
export const emptyExperience = (): ExperienceItem => ({
  isFresher: false,
  previousCompanyName: '',
  previousDesignation: '',
  previousDepartment: '',
  employmentType: '',
  joiningDate: '',
  relievingDate: '',
  previousSalary: '',
  lastDrawnSalary: '',
  totalExperience: '',
  reasonForLeaving: '',
  previousCompanyHrName: '',
  previousCompanyContact: '',
  experienceLetterFile: null,
  relievingLetterFile: null,
});

/*
 * This function is used to define the emptyDocument type.
*/
export const emptyDocument = (documentType = ''): DocumentItem => ({
  documentName: documentType,
  documentType,
  documentNumber: '',
  file: null,
  uploadDate: new Date().toISOString().slice(0, 10),
  expiryDate: '',
  verificationStatus: 'Pending',
  remarks: '',
});

/*
 * This function is used to define the defaultEmployeeFormValues type.
*/
export const defaultEmployeeFormValues = (): EmployeeFormValues => ({
  personal: {
    employeePhoto: null,
    firstName: '',
    middleName: '',
    lastName: '',
    fatherName: '',
    motherName: '',
    dateOfBirth: '',
    gender: '',
    maritalStatus: '',
    bloodGroup: '',
    phoneNumber: '',
    alternatePhoneNumber: '',
    emailID: '',
    personalEmailID: '',
    addressLine1: '',
    addressLine2: '',
    country: 'India',
    state: '',
    district: '',
    city: '',
    pincode: '',
    emergencyContactName: '',
    emergencyContactNumber: '',
    relationship: '',
  },
  education: [emptyEducation()],
  experienceType: 'Experienced',
  experience: [emptyExperience()],
  official: {
    employeeID: '',
    companyName: 'Chit Solution',
    branch: '',
    department: '',
    designation: '',
    reportingManagerID: '',
    employmentType: 'Full-Time',
    joiningDate: '',
    probationPeriod: '90',
    confirmationDate: '',
    workLocation: '',
    shiftName: '',
    weeklyOff: 'Sunday',
    employeeStatus: 'Active',
    loginUsername: '',
    loginEmail: '',
    rolePermissions: 'Employee',
    basicSalary: '',
    hra: '',
    allowances: '',
    pfDeduction: '',
    esiDeduction: '',
    otherDeductions: '',
    salaryPaymentMode: 'Bank Transfer',
    salaryEffectiveDate: '',
  },
  kyc: {
    aadhaarNumber: '',
    panNumber: '',
    voterId: '',
    passportNumber: '',
    drivingLicenceNumber: '',
    aadhaarVerificationStatus: 'Pending',
    panVerificationStatus: 'Pending',
    kycVerifiedBy: '',
    kycVerifiedDate: '',
  },
  documents: [
    emptyDocument('Aadhaar Card'),
    emptyDocument('PAN Card'),
    emptyDocument('Resume / CV'),
  ],
});

export const EMPLOYEE_TABS = [
  { id: 0, key: 'personal', label: 'Personal', description: 'Basic personal information' },
  { id: 1, key: 'education', label: 'Education', description: 'Qualifications & certificates' },
  { id: 2, key: 'experience', label: 'Experience', description: 'Previous employment' },
  { id: 3, key: 'official', label: 'Official', description: 'Work & salary details' },
  { id: 4, key: 'kyc', label: 'KYC', description: 'Identity verification' },
  { id: 5, key: 'documents', label: 'Documents', description: 'Employee files' },
] as const;
