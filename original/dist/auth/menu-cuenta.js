export function accountMenu({ session, esc }) {
  const { account, role } = session;
  const home = role === 'usuario' ? 'usuario' : 'emprendedor';
  const initials = account.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const otherRole = role === 'usuario' ? 'emprendedor' : 'usuario';
  return `<button class="account-menu-toggle" data-action="account-menu" id="account-menu-button" aria-label="Mi cuenta" title="Mi cuenta de ${esc(account.name)}" aria-expanded="false" aria-controls="account-menu"><span class="account-avatar" aria-hidden="true">${esc(initials)}</span></button>
    <div class="account-menu-panel" id="account-menu" hidden>
      <div class="menu-identity"><span class="account-avatar" aria-hidden="true">${esc(initials)}</span><div><strong>${esc(account.name)}</strong><small>${esc(account.email)}</small><span class="menu-active-role">${role === 'usuario' ? 'Usuaria' : 'Emprendedor'}</span></div></div>
      <nav aria-label="Menú de cuenta"><a href="#${home}">Mi inicio</a>${role === 'usuario' ? '<a href="#perfil">Mi perfil</a><a href="#pedidos">Mis pedidos</a><a href="#asistente">Asistente de estilo</a>' : '<a href="#mi-marca">Mi marca</a>'}<a href="#solicitudes">${role==='usuario'?'Mis solicitudes':'Solicitudes'}</a><a href="#mensajes">Mensajes del pedido</a><a href="#notificaciones">Notificaciones</a><a href="#novedades">${role==='usuario'?'Novedades de marcas':'Novedades de mi marca'}</a><a href="#ayuda">Ayuda e información de uso</a></nav>
      <div class="menu-profiles"><button data-action="switch-profile" data-id="${otherRole}">Cambiar a ${otherRole === 'usuario' ? 'usuaria' : otherRole} <span aria-hidden="true">→</span></button></div>
      <button class="menu-logout" data-action="logout">Cerrar sesión</button>
    </div>`;
}
