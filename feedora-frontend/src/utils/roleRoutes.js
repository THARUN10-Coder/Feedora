export const ROLE_HOME_PATHS = {
  donor: '/donor',
  ngo: '/ngo',
  volunteer: '/volunteer',
  admin: '/admin',
}

export function getRoleHomePath(role) {
  return ROLE_HOME_PATHS[role] || '/'
}
