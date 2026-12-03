import { toast } from 'sonner';
import { API } from './api';
export async function downloadReport() {
  try {
    const response = await fetch(`${API}/api/reports.csv`, { credentials: 'include' });
    if (!response.ok) throw new Error('Unable to export report');
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'swiftroute-deliveries.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Report downloaded');
  } catch (e) {
    toast.error((e as Error).message);
  }
}
