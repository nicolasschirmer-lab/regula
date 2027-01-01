import {createCitadelTransport} from './citadel-transport.mjs';
import {createCitadelProvider} from './citadel-provider.mjs';
import {createMembershipStore} from './membership-store.mjs';
import {createAccessPolicy} from './access-policy.mjs';
// Internal composition root. Not wired to HTTP business routes.
// Configuration and database must be supplied by trusted server startup.
export function createCitadelAccess({transport,db,timeoutMs=1000}={}){
 const introspect=createCitadelTransport(transport);
 const loadMemberships=createMembershipStore(db);
 const verify=createCitadelProvider({introspect,loadMemberships});
 return createAccessPolicy({verify,timeoutMs});
}
