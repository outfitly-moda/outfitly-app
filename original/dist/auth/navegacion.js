export const userRoutes = ['usuario', 'perfil', 'outfits', 'mis-outfits', 'favoritos', 'pedidos'];
export const entrepreneurRoutes = ['emprendedor', 'mi-marca', 'productos', 'registrar-producto', 'editar-producto', 'ventas', 'crear-novedad', 'editar-novedad'];
export const profileHome = role => role === 'emprendedor' ? 'emprendedor' : 'usuario';
export function routeAccess(route, session) {
  if(route==='asistente')return session?.role==='emprendedor'?{allowed:false,redirect:'emprendedor',message:'El asistente de estilo está disponible en el perfil de usuario. Cambia a usuaria desde Mi cuenta.'}:{allowed:true};
  if (route === 'closet') return { allowed: false, redirect: session ? profileHome(session.role) : 'inicio' };
  if (session && (!route || route === 'inicio')) return { allowed: false, redirect: profileHome(session.role) };
  if(route.startsWith('editar-novedad/'))route='editar-novedad';
  if(route.startsWith('editar-producto/'))route='editar-producto';
  if(route.startsWith('mensajes/'))route='mensajes';
  if(route==='solicitudes'||route==='mensajes'||route==='notificaciones')return session?{allowed:true}:{allowed:false,redirect:'ingresar-usuario'};
  const required = userRoutes.includes(route) ? 'usuario' : entrepreneurRoutes.includes(route) ? 'emprendedor' : null;
  if (!required) return { allowed: true };
  if (!session) return { allowed: false, redirect: `ingresar-${required}` };
  if (session.role !== required) return { allowed: false, redirect: profileHome(session.role), message: `Esta sección pertenece al perfil de ${required}. Cámbialo desde Mi cuenta.` };
  return { allowed: true };
}
