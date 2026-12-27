import { useApi } from '../hooks/useApi';
import { getConfig } from '../api/tables';

let savedConfig = null;

export function useConfig() {
  return useApi(async () => {
    if (!savedConfig) savedConfig = await getConfig();
    return savedConfig;
  }, []);
}
