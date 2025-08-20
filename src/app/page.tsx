'use client';

import { useEffect, useState } from 'react';
import { getWebAuthClient } from '@lit-protocol/vincent-app-sdk/webAuthClient';
import { isExpired } from '@lit-protocol/vincent-app-sdk/jwt';

export default function VincentLogin() {
  const [pkpAddress, setPkpAddress] = useState<string | null>(null);
  const [jwtStr, setJwtStr] = useState<string | null>(null);

  useEffect(() => {
    const vincentAppClient = getWebAuthClient({ appId: 4195307566 });

    const authenticateUser = async () => {
      // Case 1: User redirected back with JWT in URL
      if (vincentAppClient.uriContainsVincentJWT()) {
        const result = await vincentAppClient.decodeVincentJWTFromUri(window.location.origin + '/');

        if (result) {
          const { decodedJWT, jwtStr } = result;

          // Save JWT locally
          localStorage.setItem('VINCENT_AUTH_JWT', jwtStr);

          // Clean up URL
          vincentAppClient.removeVincentJWTFromURI();

          setJwtStr(jwtStr);
          setPkpAddress(decodedJWT.payload.pkpInfo.ethAddress);
        }
        return;
      }

      // Case 2: Check stored JWT in localStorage
      const storedJwt = localStorage.getItem('VINCENT_AUTH_JWT');
      let expired = true;
      let decodedJWT: any = null;

      if (storedJwt) {
        const result = await vincentAppClient.decodeVincentJWTFromUri(storedJwt);

        console.log('Decoded JWT from localStorage:', result);
        if (result) {
          decodedJWT = result?.decodedJWT;
          expired = isExpired(decodedJWT); // ✅ pass decoded object
        }
      }

      if (!storedJwt || expired || !decodedJWT) {
        // Redirect to Vincent Connect page if no valid JWT
        vincentAppClient.redirectToConnectPage({ redirectUri: window.location.href });
      } else {
        setJwtStr(storedJwt);
        setPkpAddress(decodedJWT.pkpInfo.ethAddress);
      }
    };

    authenticateUser();
  }, []);

  if (!pkpAddress) return <p>Connecting to Vincent...</p>;

  return (
    <div>
      <h3>Authenticated Vincent User</h3>
      <p>PKP Address: <code>{pkpAddress}</code></p>
      <p>JWT: <code>{jwtStr}</code></p>
    </div>
  );
}
