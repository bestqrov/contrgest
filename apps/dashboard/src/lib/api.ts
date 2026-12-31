import axios from 'axios';
import type { ApiResponse } from '@field-ops/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const apiClient = axios.create({
  baseURL: `${API_BASE}/api/v1`,
  withCredentials: true,
  timeout: 30_000,
});

let accessToken: string | null = null;

export function setAccessToken(token: string): void {
  accessToken = token;
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401 && !err.config._retry) {
      err.config._retry = true;
      try {
        const refresh = localStorage.getItem('refreshToken');
        if (!refresh) throw err;

        const resp = await axios.post(`${API_BASE}/api/v1/auth/refresh`, { refreshToken: refresh });
        const { accessToken: newToken } = resp.data.data;
        setAccessToken(newToken);
        err.config.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(err.config);
      } catch {
        localStorage.removeItem('refreshToken');
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(err);
  },
);

export async function fetchDashboard() {
  const { data } = await apiClient.get<ApiResponse>('/dashboard/overview');
  return data.data;
}

export async function fetchActivityFeed(limit = 20) {
  const { data } = await apiClient.get<ApiResponse>(`/dashboard/activity-feed?limit=${limit}`);
  return data.data;
}

export interface Page<T> {
  items: T[];
  total: number;
  totalPages: number;
}

function pagedFetcher<T>(path: string) {
  return async (params: Record<string, string>): Promise<Page<T>> => {
    const { data } = await apiClient.get<ApiResponse<T[]>>(path, { params });
    return { items: data.data ?? [], total: data.meta?.total ?? 0, totalPages: Math.max(1, data.meta?.totalPages ?? 1) };
  };
}

export interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  role: string;
  status: string;
  zone: string | null;
  hireDate: string;
  hasPassword: boolean;
  device: { id: string; model: string; status: string; lastSeenAt: string | null } | null;
}

export type EmployeeRef = Pick<Employee, 'id' | 'firstName' | 'lastName'>;

export const fetchEmployees = pagedFetcher<Employee>('/employees');

export async function fetchAllEmployees(): Promise<EmployeeRef[]> {
  const all: EmployeeRef[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const result = await fetchEmployees({ status: 'ACTIVE', limit: '100', page: String(page) });
    all.push(...result.items);
    pages = result.totalPages;
  }
  return byFirstName(all);
}

export async function fetchAllCreators(): Promise<EmployeeRef[]> {
  const all: EmployeeRef[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const result = await fetchCreators({ status: 'ACTIVE', limit: '100', page: String(page) });
    all.push(...result.items);
    pages = result.totalPages;
  }
  return byFirstName(all);
}

function byFirstName(people: EmployeeRef[]): EmployeeRef[] {
  return people.sort((a, b) => a.firstName.localeCompare(b.firstName));
}

export type EmployeeInput = Partial<
  Pick<Employee, 'employeeNumber' | 'firstName' | 'lastName' | 'phone' | 'email' | 'role' | 'status' | 'zone' | 'hireDate'>
>;

export async function createEmployee(input: EmployeeInput): Promise<Employee> {
  const { data } = await apiClient.post('/employees', input);
  return data.data;
}

export async function updateEmployee(id: string, input: EmployeeInput): Promise<void> {
  await apiClient.patch(`/employees/${id}`, input);
}

export async function setEmployeePassword(id: string, password: string): Promise<void> {
  await apiClient.put(`/employees/${id}/password`, { password });
}

export interface Device {
  id: string;
  imei: string;
  serialNumber: string;
  model: string;
  androidVersion: string;
  status: string;
  batteryLevel: number | null;
  lastSeenAt: string | null;
  mdmEnrolled: boolean;
  employee: EmployeeRef | null;
}

export const fetchDevices = pagedFetcher<Device>('/devices');

export async function createDevice(
  input: Pick<Device, 'imei' | 'serialNumber' | 'model' | 'androidVersion'> & { employeeId?: string },
): Promise<void> {
  await apiClient.post('/devices', input);
}

export async function updateDevice(id: string, input: { status: string; employeeId: string | null }): Promise<void> {
  await apiClient.patch(`/devices/${id}`, input);
}

export async function generateEnrollmentToken(deviceId: string): Promise<{ token: string; expiresInHours: number }> {
  const { data } = await apiClient.post(`/devices/${deviceId}/enrollment-token`);
  return data.data;
}

export interface Sale {
  id: string;
  saleNumber: string;
  clientName: string;
  clientPhone: string | null;
  amount: string;
  currency: string;
  saleDate: string;
  isPaid: boolean;
  paymentDate: string | null;
  paymentMethod: string | null;
  employee: EmployeeRef;
}

export const fetchSales = pagedFetcher<Sale>('/sales');

export async function createSale(input: {
  saleNumber: string; employeeId: string; clientName: string; clientPhone?: string;
  amount: number; saleDate: string; notes?: string;
}): Promise<void> {
  await apiClient.post('/sales', input);
}

export async function markSalePaid(id: string, paymentMethod: string): Promise<void> {
  await apiClient.patch(`/sales/${id}/paid`, { paymentMethod });
}

export interface Contract {
  id: string;
  contractNumber: string;
  type: string;
  startDate: string;
  endDate: string | null;
  salary: string;
  currency: string;
  isSigned: boolean;
  signedAt: string | null;
  employee: EmployeeRef;
}

export const fetchContracts = pagedFetcher<Contract>('/contracts');

export async function createContract(input: {
  contractNumber: string; employeeId: string; type: string;
  startDate: string; endDate?: string; salary: number; terms?: string;
}): Promise<void> {
  await apiClient.post('/contracts', input);
}

export async function signContract(id: string): Promise<void> {
  await apiClient.patch(`/contracts/${id}/sign`);
}

export interface Message {
  id: string;
  contactPhone: string | null;
  contactName: string | null;
  channel: 'WHATSAPP' | 'MESSENGER' | 'INSTAGRAM' | 'TELEGRAM' | 'SIGNAL' | 'SMS' | 'OTHER';
  appPackage: string | null;
  direction: 'INBOUND' | 'OUTBOUND';
  type: string;
  content: string | null;
  hasMedia: boolean;
  timestamp: string;
  isGroupMessage: boolean;
  groupName: string | null;
  isFlagged: boolean;
  flagReason: string | null;
  deletedAt: string | null;
  employee: EmployeeRef;
}

export const fetchMessages = pagedFetcher<Message>('/messages');

export interface Submission {
  id: string;
  submissionNumber: string;
  platform: string;
  contentType: string;
  title: string | null;
  description: string | null;
  status: string;
  reviewNotes: string | null;
  createdAt: string;
  inCommission: boolean;
  creator: EmployeeRef;
}

export const fetchSubmissions = pagedFetcher<Submission>('/content');

export async function uploadSubmission(form: FormData): Promise<void> {
  // Large videos take minutes; the server decides when to give up
  await apiClient.post('/content', form, { timeout: 0 });
}

export async function reviewSubmission(id: string, input: { status: string; reviewNotes?: string }): Promise<void> {
  await apiClient.patch(`/content/${id}/review`, input);
}

/** Temporary link to a stored file: `/content/:id/file` or `/messages/:id/media`. */
export async function fetchFileUrl(path: string): Promise<string> {
  const { data } = await apiClient.get(path);
  return data.data.url;
}

export interface Creator {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  tiktokHandle: string | null;
  instagramHandle: string | null;
  youtubeHandle: string | null;
  commissionRate: string;
  status: string;
  totalEarnings: string;
  _count: { submissions: number };
}

export type CreatorInput = {
  firstName: string; lastName: string; phone: string; email?: string | null; commissionRate: number; status?: string;
  tiktokHandle?: string; instagramHandle?: string; youtubeHandle?: string;
};

export const fetchCreators = pagedFetcher<Creator>('/creators');

export async function createCreator(input: CreatorInput): Promise<void> {
  await apiClient.post('/creators', input);
}

export async function updateCreator(id: string, input: CreatorInput): Promise<void> {
  await apiClient.patch(`/creators/${id}`, input);
}

export interface Commission {
  id: string;
  period: string;
  baseAmount: string;
  bonusAmount: string;
  totalAmount: string;
  currency: string;
  isPaid: boolean;
  paidAt: string | null;
  paymentRef: string | null;
  creator: EmployeeRef;
  _count: { lines: number };
}

export const fetchCommissions = pagedFetcher<Commission>('/creators/commissions');

export async function payCommission(id: string, paymentRef?: string): Promise<void> {
  await apiClient.patch(`/creators/commissions/${id}/pay`, { paymentRef });
}

/** French message for the API errors a form can run into. */
export function apiErrorMessage(err: unknown, duplicateMessage = 'Cette valeur est déjà utilisée.'): string {
  if (!axios.isAxiosError(err) || !err.response) return 'Serveur injoignable. Réessayez.';
  const { error, details, message } = err.response.data ?? {};
  if (error === 'ALREADY_EXISTS') return duplicateMessage;
  if (message === 'Employee already has a device assigned') return 'Cet employé a déjà un appareil.';
  if (error === 'CONFLICT') return 'Déjà fait. Rechargez la page.';
  if (error === 'SERVICE_UNAVAILABLE') return 'Service momentanément indisponible. Réessayez.';
  if (error === 'INVALID_MIME_TYPE') return 'Format non accepté. Utilisez MP4, MOV, JPG, PNG ou WebP.';
  if (error === 'FILE_TOO_LARGE') return 'Fichier trop volumineux.';
  if (error === 'NOT_FOUND') return 'Introuvable.';
  if (error === 'VALIDATION_ERROR') {
    const labels: Record<string, string> = {
      phone: 'téléphone', email: 'email', password: 'mot de passe', hireDate: "date d'embauche",
      firstName: 'prénom', lastName: 'nom', employeeNumber: 'matricule', imei: 'IMEI (15 chiffres)', amount: 'montant', salary: 'salaire', commissionRate: 'taux de commission (0 à 100)',
      endDate: 'date de fin (après le début)',
    };
    return `Champ invalide : ${Object.keys(details ?? {}).map((k) => labels[k] ?? k).join(', ')}`;
  }
  if (err.response.status === 400 && error === 'FORBIDDEN') return 'Vous ne pouvez pas changer votre propre rôle ou statut.';
  if (err.response.status === 403) return 'Accès réservé à l\'administrateur.';
  return message ?? 'Une erreur est survenue.';
}

export async function fetchAlerts(params?: Record<string, string>) {
  const { data } = await apiClient.get<ApiResponse>('/alerts', { params });
  return data;
}

export async function fetchLiveGps() {
  const { data } = await apiClient.get<ApiResponse>('/gps/live');
  return data.data;
}

export async function fetchSalesSummary(days = 30) {
  const { data } = await apiClient.get<ApiResponse<{ total: { amount: string | number; count: number } }>>(`/sales/summary?days=${days}`);
  return data.data;
}
