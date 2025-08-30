import { Redirect } from 'expo-router';
import { BASE_URL } from './config';

export default function Index() {
  return <Redirect href="/LoginScreen" />;
}
