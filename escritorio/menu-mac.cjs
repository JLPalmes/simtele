'use strict';

function menuMac(nombre, extras = []) {
  const opcion = (role, label, accelerator) => ({role, label, accelerator});
  const separador = () => ({type:'separator'});
  return [
    {label:nombre, submenu:[
      opcion('about', 'Acerca de ' + nombre),
      separador(),
      {role:'services', label:'Servicios', submenu:[]},
      separador(),
      opcion('hide', 'Ocultar ' + nombre, 'Cmd+H'),
      opcion('hideOthers', 'Ocultar las demás', 'Alt+Cmd+H'),
      opcion('unhide', 'Mostrar todo'),
      separador(),
      opcion('quit', 'Salir de ' + nombre, 'Cmd+Q')
    ]},
    ...extras,
    {label:'Edición', submenu:[
      opcion('undo','Deshacer','Cmd+Z'),
      opcion('redo','Rehacer','Shift+Cmd+Z'),
      separador(),
      opcion('cut','Cortar','Cmd+X'),
      opcion('copy','Copiar','Cmd+C'),
      opcion('paste','Pegar','Cmd+V'),
      opcion('selectAll','Seleccionar todo','Cmd+A')
    ]},
    {label:'Ventana', submenu:[
      opcion('minimize','Minimizar','Cmd+M'),
      opcion('zoom','Ajustar tamaño'),
      opcion('close','Cerrar ventana','Cmd+W'),
      separador(),
      opcion('front','Traer todo al frente')
    ]}
  ];
}
module.exports = {menuMac};
