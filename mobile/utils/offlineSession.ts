import AsyncStorage from '@react-native-async-storage/async-storage';
import { Buffer } from 'buffer';
import { getApiUrl } from '../config';
import { verify } from './jwt';

export async function getOfflineSession() {
  const values = await AsyncStorage.multiGet(['accessToken', 'companyId']);
  const token = values[0][1];
  const companyId = values[1][1];
  if (!token || !companyId || !(await verify(token))) return null;

  const subject = JSON.parse(
    Buffer.from(token.split('.')[1], 'base64').toString()
  ).sub;
  if (typeof subject !== 'string' || !subject) return null;
  const url = await getApiUrl();
  return {
    token,
    companyId,
    url,
    key: JSON.stringify([url, companyId, subject])
  };
}
