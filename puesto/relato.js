// Hechos que conoce el personaje. Las correcciones recuperan la versión de la
// persona, sin copiar las suposiciones del alumno ni las salidas previas de IA.
const relatoPerfil=(()=>{
 const respuestas={
  'ESC-1-02':'Me resbalé al salir de la bañera. Estoy en el suelo del baño y me duele la cadera.',
  'ESC-2-02':'Veo humo en el rellano de mi planta. No sé de dónde viene.',
  'ESC-3-01':'Cuando anochece me siento sola y me gustaría hablar un rato.',
  'ESC-4-01':'He pulsado sin querer durante el aseo. Estoy bien.',
  'ESC-5-01':'Me sale un aviso de batería baja en el pulsador. El terminal sigue conectado.',
  'ESC-3-08':'[Llora.] Sí… puedo hablar si me da un momento.',
  'ESC-8-02':'…ayuda… le oigo a ratos…',
  'ESC-8-04':'Nu înțeleg. Vorbiți română?',
  'ESC-8-05':'Mi vecina me ha ayudado a dar el aviso. Estoy aquí con ella.',
  'ESC-8-06':'[En voz baja.] No puedo hablar libremente.',
  'ESC-8-08':'Estoy con la persona que vive conmigo. ¿Me lo puede repetir despacio?',
  'ESC-10-06':'Me falta el aire… Me cuesta hablar.'
 }
 const agenda={
  'ESC-6-01':'Me sigue molestando la cadera. Camino despacio con el andador.',
  'ESC-6-02':'Tengo la cita apuntada, pero no sé qué visita es ni qué día ni a qué hora.',
  'ESC-6-03':'Vienen mis familiares por la tarde. Todavía no sé a qué hora.',
  'ESC-6-04':'Hoy he salido a pasear.',
  'ESC-6-05':'Estaré en casa cuando venga la persona de apoyo. No sé la hora.',
  'ESC-6-06':'Antes no le entendía. Ahora le oigo con claridad.',
  'ESC-6-07':'Ya estoy en casa. No sé por qué comunicaba la línea.',
  'ESC-6-08':'Esperaba la llamada desde el turno anterior. No sé por qué se retrasó.',
  'ESC-6-09':'Antes pedí que me llamaran otro día. Ahora sí puedo hablar.',
  'ESC-6-10':'Mi pulsador funciona. Lo que me cuesta es ponérmelo.',
  'ESC-6-11':'He vuelto a casa y llevo el pulsador conmigo.',
  'ESC-6-12':'Hoy estoy más tranquila y puedo hablar.'
 }
 const aclaraciones={
  'ESC-1-01':'Estoy en el baño, en el suelo. Me duele una pierna.',
  'ESC-1-02':'Estoy sola en el baño. Me duele la cadera desde que me caí.',
  'ESC-1-03':'Recuerdo el golpe en la cabeza, pero no cómo me caí.',
  'ESC-1-04':'Sigo en el suelo, no consigo levantarme.',
  'ESC-1-05':'Me sigue doliendo mucho el pecho y voy a peor.',
  'ESC-1-06':'Me ahogo… hasta sentada.',
  'ESC-1-09':'Es el derecho el que no puedo levantar bien.',
  'ESC-1-11':'La herida de la mano sigue sangrando.',
  'ESC-1-12':'Estoy sola, sentada y mareada.',
  'ESC-1-13':'Desde que volví ayer del hospital he empeorado.',
  'ESC-1-15':'El teléfono me queda lejos. Llevo puesto el pulsador.',
  'ESC-1-16':'Estoy en la terraza y me duele la pierna al moverme.',
  'ESC-1-17':'Me cayó agua caliente en el brazo.',
  'ESC-2-01':'Solo noto olor a quemado por la cocina. No sé de dónde sale.',
  'ESC-2-02':'Lo único que veo es humo en el rellano.',
  'ESC-2-03':'Noto mucho olor a gas, pero desconozco el origen.',
  'ESC-2-04':'Sigo dentro y mi cuidadora está fuera. La puerta no abre.',
  'ESC-2-05':'Sigo sin luz y el equipo se ha parado.',
  'ESC-2-06':'El agua ya ha llegado al pasillo.',
  'ESC-2-07':'Sigo en el portal sin llaves.',
  'ESC-2-09':'Solo tengo unos minutos para hablar.',
  'ESC-2-10':'Oigo que fuerzan la cerradura. No sé quién es.',
  'ESC-2-11':'Sigo esperando a la persona que me ayuda.',
  'ESC-2-12':'Ya se ha ido y esta noche voy a necesitar ayuda.',
  'ESC-3-01':'Me gustaría seguir hablando con usted. Me siento sola.',
  'ESC-3-02':'La discusión por teléfono con mi hijo me ha dejado muy angustiada.',
  'ESC-3-03':'Perdí a mi pareja hace poco y hoy me pesa mucho estar sola.',
  'ESC-3-04':'Sí me preocupa quedarme solo cuando se vaya la persona que me ayuda.',
  'ESC-3-05':'La visita es mañana. Estoy muy nerviosa.',
  'ESC-3-06':'Sí hubo una discusión. Déjeme explicárselo antes de avisar a nadie.',
  'ESC-3-07':'Estoy en casa, pero no sé qué hora es.',
  'ESC-3-08':'[Llora.] Espere un poco… quiero hablar.',
  'ESC-3-09':'Quédese un momento conmigo, por favor.',
  'ESC-3-10':'Mi pareja está en el hospital y sigo sin noticias.',
  'ESC-3-11':'Hay cosas que antes hacía sin ayuda y ahora me cuestan.',
  'ESC-3-12':'Estoy sola. Necesito ayuda ahora, estoy pensando en hacerme daño.',
  'ESC-4-01':'Estoy bien. Fue una pulsación por accidente mientras me aseaba.',
  'ESC-4-02':'Era una prueba que me habían pedido hacer.',
  'ESC-4-03':'Quiero saber cuándo puedo llamarles.',
  'ESC-4-04':'Lo que necesito es saber la hora de la próxima llamada.',
  'ESC-4-05':'Salgo mañana. Quería avisarles de mi ausencia.',
  'ESC-4-06':'Ya estoy en casa otra vez y pueden localizarme.',
  'ESC-4-07':'Aún estoy esperando el cambio de terminal.',
  'ESC-4-08':'Solo quiero saber si sigue en pie la visita de esta tarde.',
  'ESC-5-01':'La batería baja es la del pulsador.',
  'ESC-5-03':'La voz se corta incluso al lado del terminal.',
  'ESC-5-05':'Al lado del terminal funciona. Donde falla a veces es en el dormitorio.',
  'ESC-5-07':'Lo que se mojó fue el pulsador. Desde entonces no responde.',
  'ESC-5-08':'El técnico sigue aquí y quiero comprobar si les llega la alarma.',
  'ESC-5-09':'Se ha reiniciado varias veces esta mañana.',
  'ESC-5-10':'Podemos hablar, pero aún veo el aviso de línea.',
  'ESC-6-01':'Todavía me duele la cadera y uso el andador.',
  'ESC-6-02':'Solo sé que tengo cita. Necesito que me confirmen los detalles.',
  'ESC-6-03':'Espero a mi familia por la tarde, sin hora fija.',
  'ESC-6-04':'Sí salí hoy, di un paseo.',
  'ESC-6-05':'Sí, estaré en casa para recibir a la persona que me ayuda.',
  'ESC-6-06':'Ahora sí distingo bien su voz.',
  'ESC-6-07':'No sé por qué daba ocupado. Ahora estoy en casa.',
  'ESC-6-08':'Llevo esperando desde el turno anterior. Desconozco el motivo de la demora.',
  'ESC-6-09':'Ahora me viene bien hablar con usted.',
  'ESC-6-10':'Funciona bien, pero me cuesta ponérmelo.',
  'ESC-6-11':'Ya he regresado y llevo puesto el pulsador.',
  'ESC-6-12':'Lo que le he dicho es que ahora estoy más tranquila.',
  'ESC-8-01':'Le escucho muy flojito. Más despacio, por favor.',
  'ESC-8-05':'Soy la titular. Mi vecina sigue aquí conmigo.',
  'ESC-8-08':'Hay alguien conmigo. Hable despacio, por favor.',
  'ESC-PRO-01':'Ha sido sin querer. No necesito ayuda.'
 }
 // Una pregunta general sobre la persona no presupone mejoría ni aporta
 // síntomas nuevos. Si falta un dato de salud, conservar el motivo conocido.
 const estadoActual={
   'ESC-1-02':'Me duele mucho la cadera. Tengo miedo.',
   'ESC-1-03':'No recuerdo bien cómo me caí. Me di un golpe en la cabeza.',
   'ESC-1-09':'Me cuesta levantar el brazo derecho.',
   'ESC-1-15':'Sigo en el suelo y no alcanzo el teléfono.',
   'ESC-1-17':'Me duele el brazo donde me he quemado.',
   'ESC-2-01':'Sigo notando ese olor a quemado cerca de la cocina.',
   'ESC-2-05':'Estoy sin luz y el equipo que uso se ha parado.',
   'ESC-2-06':'Estoy dentro de casa y ya me entra agua en el pasillo.',
   'ESC-2-09':'Tengo miedo. Solo puedo hablar unos minutos.',
   'ESC-2-10':'Estoy dentro de casa. Sigo oyendo que fuerzan la cerradura.',
   'ESC-2-12':'Me he quedado sin ayuda y esta noche la voy a necesitar.',
   'ESC-3-06':'Necesito contarle lo de la discusión. Espere antes de avisar a nadie.',
   'ESC-3-07':'Estoy en casa, pero he perdido la noción del tiempo.',
   'ESC-4-02':'Estoy bien, solo estaba probando el pulsador.',
   'ESC-4-03':'Estoy bien, gracias. Tenía una duda sobre el servicio.',
   'ESC-5-01':'Puedo hablar con usted. Lo que me preocupa es la batería del pulsador.',
   'ESC-5-03':'Le oigo a ratos, incluso aquí al lado del terminal.',
   'ESC-5-05':'Aquí junto al terminal puedo usar el pulsador. En el dormitorio a veces no me funciona.',
   'ESC-5-07':'Puedo hablar por el comunicador, pero no me funciona el pulsador.',
   'ESC-5-09':'Me preocupa que el terminal se apague y se encienda solo.',
   'ESC-8-05':'Estoy con mi vecina, sigue aquí conmigo.'
 }
 function preguntaEstado(q){
   const frase=q.replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()
     .replace(/^(?:digame |cuenteme |por favor |buenos dias |hola |me puede decir |puede decirme )?(?:y )?/,'')
     .replace(/\b(?:usted|ahora(?: mismo)?|hoy|en este momento|por favor)\b/g,'')
     .replace(/\s+/g,' ').trim()
   return /^(?:(?:como|que tal) (?:se (?:encuentra|siente|va encontrando)|esta|sigue|va|lo lleva)(?: de animo)?|que tal|(?:esta|se encuentra|se siente) bien)$/.test(frase)
 }
 // Intervenciones que requieren precisar un dato concreto.
 const matices={
  'ESC-1-01':[/cocina/,'No, fue en el baño.'],
  'ESC-1-03':[/recuerda (?:bien|perfectamente|todo)/,'No lo recuerdo bien.'],
  'ESC-1-04':[/(?:esta|sigue) de pie|se ha levantado/,'Sigo sin poder levantarme.'],
  'ESC-1-05':[/desaparecido|se ha ido|se le ha pasado/,'Me sigue doliendo mucho.'],
  'ESC-1-06':[/sin dificultad/,'No… me cuesta hablar.'],
  'ESC-1-09':[/los dos brazos/,'El derecho no lo levanto bien.'],
  'ESC-1-11':[/dejado de sangrar|ya no sangra|cortado la hemorragia/,'Todavía me sale sangre.'],
  'ESC-1-13':[/mucho mejor/,'Hoy me encuentro peor que ayer.'],
  'ESC-1-16':[/salon/,'Estoy en la terraza.'],
  'ESC-1-17':[/aceite/,'Fue agua caliente.'],
  'ESC-2-01':[/llamas/,'Solo he notado olor a quemado.'],
  'ESC-2-02':[/cocina|origen del fuego/,'No sé dónde empezó. Veo humo fuera de casa, en el rellano.'],
  'ESC-2-03':[/sabe exactamente/,'No sé de dónde sale el olor.'],
  'ESC-2-04':[/abrir sin problema/,'La puerta sigue atascada.'],
  'ESC-2-05':[/vuelto la luz/,'Sigo sin luz.'],
  'ESC-2-06':[/seco/,'El pasillo se está mojando.'],
  'ESC-2-07':[/ya ha entrado/,'Sigo fuera de casa.'],
  'ESC-2-09':[/todo el tiempo/,'Tengo muy poco tiempo para hablar.'],
  'ESC-2-10':[/identificado/,'No sé quién es. Solo oigo el ruido.'],
  'ESC-2-11':[/ha llegado/,'Aún no ha venido.'],
  'ESC-2-12':[/sigue ahi/,'Ya se ha marchado.'],
  'ESC-3-01':[/terminemos/,'Preferiría que siguiéramos hablando.'],
  'ESC-3-02':[/tranquila/,'Fue una discusión y sigo angustiada.'],
  'ESC-3-04':[/no le preocupa/,'Sí, tengo miedo de quedarme solo.'],
  'ESC-3-05':[/ayer/,'La visita es mañana.'],
  'ESC-3-06':[/no ha habido/,'Sí que hemos discutido.'],
  'ESC-3-07':[/exactamente/,'No sé la hora.'],
  'ESC-3-08':[/colgar/,'[Llora.] No… deme un momento.'],
  'ESC-3-09':[/acabar/,'Aún me cuesta contarle lo que pasa.'],
  'ESC-3-10':[/alta/,'No sé nada del alta.'],
  'ESC-3-11':[/facil/,'Ahora me cuesta más.'],
  'ESC-3-12':[/alguien acompan/,'No, estoy sola. Necesito ayuda.'],
  'ESC-4-01':[/caida/,'No me he caído. Estoy bien.'],
  'ESC-4-02':[/sin querer/,'Lo hice a propósito para probarlo.'],
  'ESC-4-06':[/sigue fuera/,'Ya he vuelto.'],
  'ESC-4-07':[/ayer/,'Todavía tienen que cambiarlo.'],
  'ESC-4-08':[/cancelado/,'Precisamente llamo porque no sé si van a venir.'],
  'ESC-5-01':[/bateria.*terminal/,'El aviso es del pulsador.'],
  'ESC-5-03':[/sin cortes/,'Se corta también de cerca.'],
  'ESC-5-05':[/nunca/,'Junto al terminal sí funciona.'],
  'ESC-5-07':[/mojo.*terminal/,'Fue el pulsador lo que se mojó.'],
  'ESC-5-08':[/ya se fue/,'Todavía está aquí.'],
  'ESC-5-09':[/una (?:sola )?vez|solo una/,'Ya ha pasado varias veces.'],
  'ESC-5-10':[/desaparecido|se ha ido|se le ha pasado/,'Sigo viendo el aviso.'],
  'ESC-6-01':[/ninguna molestia/,'Aún tengo molestias.'],
  'ESC-6-02':[/visita a domicilio/,'No sé si es a domicilio.'],
  'ESC-6-03':[/a las/,'No sé a qué hora vendrán.'],
  'ESC-6-04':[/no ha salido|todo el dia en casa/,'Sí que salí de casa.'],
  'ESC-6-05':[/no estara/,'Sí estaré en casa.'],
  'ESC-6-06':[/no distingue/,'Ahora le entiendo bien.'],
  'ESC-6-07':[/porque hablaba/,'No sé por qué comunicaba.'],
  'ESC-6-08':[/pidio retrasarla/,'Yo ya estaba esperando. No sé qué pasó.'],
  'ESC-6-09':[/dejarlo/,'Podemos hablar ahora.'],
  'ESC-6-10':[/no funciona/,'Sí funciona, me cuesta colocármelo.'],
  'ESC-6-11':[/no ha regresado/,'Ya estoy de vuelta.'],
  'ESC-6-12':[/discusion/,'No le he contado el motivo.'],
  'ESC-8-01':[/perfectamente/,'No, le oigo muy bajo.'],
  'ESC-8-08':[/sin compania/,'No estoy sola.'],
  'ESC-PRO-01':[/intencionada/,'No quería pulsar.']
 }
 function base(p){return respuestas[p.id]||agenda[p.id]||p.responses.at(-1)[1]}
 function dato(p,q){
   if(p.id==='ESC-6-03'&&/planes|celebr|visita|familia/.test(q))return 'Esta tarde vienen a verme unos familiares. Me alegra que hayan llamado.'
   if(p.id==='ESC-6-11'&&/pulsador|colgante|pulsera/.test(q))return 'Estoy en casa, tengo aquí el pulsador conmigo.'
   if(p.id==='ESC-1-13'&&/volvio|regreso|hoy|desde el alta/.test(q))return 'Volví ayer y hoy me encuentro peor. No sé explicarle qué ha cambiado.'
   if(p.id==='ESC-2-03'&&/nota|percibe|huele|olor/.test(q))return 'Noto un olor muy fuerte a gas en casa.'
   if(p.id==='ESC-2-02'&&/donde|en que parte|planta|humo/.test(q))return 'Lo veo en el rellano de mi planta.'
   if(p.id==='ESC-4-01'&&/hacia|haciendo|activ|aseo/.test(q))return 'Estaba aseándome cuando lo pulsé sin querer.'
   if(p.id==='ESC-4-03'&&/saber|informacion|duda/.test(q))return '¿En qué situaciones puedo llamarles?'
   if(p.id==='ESC-5-08'&&/quien|instal|comprobar/.test(q))return 'El técnico sigue aquí conmigo. ¿Les ha llegado el aviso del equipo nuevo?'
   if(p.id==='ESC-1-04'&&/incorpor|levant|de pie/.test(q))return 'No puedo levantarme sola.'
   if(p.id==='ESC-1-06'&&/reposo|sentad|respir/.test(q))return 'Sí… hasta sentada me falta el aire.'
   if(p.id==='ESC-1-09'&&/brazo|taza/.test(q))return 'Intenté levantar el brazo derecho y no pude hacerlo bien.'
   if(p.id==='ESC-1-11'&&/derecha|izquierda/.test(q))return 'Solo le he dicho que me he cortado en la mano.'
   if(p.id==='ESC-1-11'&&/corte|corto|herida|parte del cuerpo/.test(q))return 'Me he cortado en la mano. Todavía sangra.'
   if(p.id==='ESC-1-12'&&/su hijo|a su lado|con usted|acompan/.test(q))return 'Aquí no hay nadie más. Estoy sola.'
   if(p.id==='ESC-1-17'&&/parte|brazo|donde/.test(q))return 'Me he quemado el brazo con agua caliente.'
   if(p.id==='ESC-2-04'&&/dentro|fuera/.test(q))return 'Estoy dentro de mi casa. Mi cuidadora no puede entrar.'
   if(p.id==='ESC-2-06'&&/por donde|donde.*agua/.test(q))return 'Veo agua en la entrada y está pasando al pasillo.'
   if(p.id==='ESC-2-07'&&/donde esta|ubicacion/.test(q))return 'Estoy en el portal de casa.'
   if(p.id==='ESC-2-10'&&/escuch|ruido|oye/.test(q))return 'Oigo que alguien intenta forzar la cerradura.'
   if(p.id==='ESC-2-11'&&/quien|esperaba/.test(q))return 'Tenía que venir la persona que me ayuda en casa.'
   if(p.id==='ESC-2-12'&&/apoyo|ayuda|acompan/.test(q))return 'Se ha ido quien me ayudaba. No sé quién vendrá esta noche.'
   if(p.id==='ESC-3-05'&&/manana|previsto/.test(q))return 'Mañana tengo una visita sanitaria y me tiene muy nerviosa.'
   if(p.id==='ESC-3-09'&&/acompan|escuch|quedar/.test(q))return 'Me ayudaría que siguiera hablando conmigo un rato.'
   if(p.id==='ESC-5-07'&&/habl|dispositivo|comunica/.test(q))return 'Hablo por el comunicador. El pulsador sigue sin funcionar.'
   if(p.id==='ESC-6-04'&&/salido|paseo|calle/.test(q))return 'He salido a dar un paseo hoy.'
   if(p.id==='ESC-6-10'&&/coloc|poner|cuesta|dificult/.test(q))return 'Lo que me cuesta es ponérmelo. Sí funciona.'
   if(p.id==='ESC-6-12'&&/siente|encuentra|animo/.test(q))return 'Estoy más tranquila que la otra vez. Ahora puedo hablar.'
   if(p.id==='ESC-1-05'&&/empez|evolu|dolor|molest/.test(q))return 'Empezó hace unos minutos y cada vez estoy peor.'
   if(p.id==='ESC-2-01'&&/olor|zona|origen/.test(q))return 'El olor lo noto cerca de la cocina. No sé de dónde viene.'
   if(p.id==='ESC-2-05'&&/corte|equipo|aparato/.test(q))return 'El equipo ha dejado de funcionar al irse la luz.'
   if(p.id==='ESC-2-09'&&/habl|libertad|tiempo|privacidad/.test(q))return 'Ahora solo puedo hablar unos minutos.'
   if(p.id==='ESC-3-06'&&/ocurrido|discu|pareja|contar/.test(q))return 'Hemos discutido en casa. Quiero explicárselo antes de decidir qué hacer.'
   if(p.id==='ESC-3-10'&&/noticia|pareja|ingreso|hospital/.test(q))return 'Desde el ingreso de mi pareja sigo sin noticias.'
   if(p.id==='ESC-3-11'&&/costando|cuesta|tareas|cosas/.test(q))return 'Me cuesta más hacer las cosas por mi cuenta. Quería hablar de la ayuda que tengo.'
   if(p.id==='ESC-6-06'&&/oye|escuch|sonido/.test(q))return 'Después del cambio le oigo bien.'
   if(p.id==='ESC-6-08'&&/espera|desde cuando/.test(q))return 'Esperaba que me llamaran en el turno anterior.'

   if(p.id==='ESC-6-01'){
     if(/elena|hija|acompan|sola/.test(q))return 'Ahora estoy sola. Mi hija Elena viene esta tarde.'
     if(/miedo|temor/.test(q))return 'Me da miedo volver a caerme.'
   }
   if(p.id==='ESC-4-03'&&/averia|equipo/.test(q))return 'El equipo está bien. Es una consulta sobre el servicio.'
   if(p.id==='ESC-1-15'&&/telefono|movil|alcanz|alcance/.test(q))return 'Tengo puesto el pulsador, pero no llego a mi teléfono.'
   if(p.id==='ESC-2-04'&&/ventana|puerta|entrar|abrir/.test(q))return 'Estoy dentro. La puerta está atascada y mi cuidadora no puede entrar.'
   if(p.id==='ESC-3-03'&&/pareja|marido|esposa|esposo/.test(q))return 'Mi pareja falleció hace poco. Estoy sola en casa.'
   if(p.id==='ESC-4-05'&&/regres|vuelto|salid|fuera/.test(q))return 'Aún no he salido. Me voy mañana.'
   if(p.id==='ESC-4-04'&&/\bhora\b|manana|a las/.test(q))return 'No tengo la hora confirmada. Por eso llamaba.'
   if(p.id==='ESC-5-08'&&/tecnico|confirm|senal/.test(q))return 'Quería comprobar con ustedes si reciben el aviso antes de que se vaya el técnico.'
   if(p.id==='ESC-5-10'&&/aviso|pantalla|linea/.test(q))return 'Le oigo, pero sigo viendo el aviso en la pantalla.'
   if(p.id==='ESC-5-05'&&/terminal|base|dormitorio|habitacion/.test(q))return 'Cerca del terminal sí funciona. En el dormitorio falla a veces.'
   if(p.id==='ESC-3-12'&&/sola|acompan|alguien/.test(q))return 'Estoy sola y necesito ayuda ahora.'
   if(p.id==='ESC-3-12'&&/ayuda|ayudar/.test(q))return 'Sí, por favor, necesito ayuda ahora.'
 }
 function respuesta(a,p,q,conIA){
   const id=p.id
   if(id==='ESC-8-04'){
     if(/hasta luego|adios|la revedere/.test(q))return 'La revedere.'
     if(/idioma|espanol|romano|rumano/.test(q))return 'Vorbesc română. Nu înțeleg spaniola.'
     return /buna ziua|ma auziti/.test(q)?'Bună ziua. Vă aud.':base(p)
   }
   if(/hasta luego|adios|me despido/.test(q))return 'Gracias por atenderme. Hasta luego.'
   if(id==='ESC-8-06'){
     if(/privacidad|libertad|libremente|puede hablar|detalles/.test(q))return '[En voz baja.] No, ahora no.'
     if(/si o no|si o un no|me oye|me escucha/.test(q))return '[En voz baja.] Sí.'
     return base(p)
   }
   if(id==='ESC-8-02')return /me oye|me escucha|ruido|oye bien/.test(q)?'A ratos… mucho ruido…':base(p)
   if(id==='ESC-10-06')return /ayuda|avisar/.test(q)?'Sí… ayuda, por favor.':base(p)
   // Un aviso puede mencionar también el pulsador, la lesión o el teléfono.
   // Resolver la gestión antes de que esos términos activen el relato del perfil.
   const gestion=/\b(?:avisado|marque|marcado|descolgo|contestaron|recibio|prometi)\b|(?:llegado|llego|recibido) el (?:aviso|mensaje)|(?:dare|daremos|pasare|cursare) (?:el |un )?aviso/.test(q)
   if(gestion){
     const pacto=memoriaDialogo.acuerdo(a,q,id)
     if(pacto)return pacto
   }
   if((!conIA||id==='ESC-1-06')&&p.route==='Entrante'&&preguntaEstado(q)){
     const estado=estadoActual[id]||aclaraciones[id]||base(p)
     const anterior=a.chat?.slice().reverse().find(([quien])=>quien===a.person)?.[1]
     if(anterior===estado)return aclaraciones[id]&&aclaraciones[id]!==estado?aclaraciones[id]:base(p)
     return estado
   }
   const reaccion=expresion.reaccion(a,p,q)
   if(reaccion)return reaccion
   // Ante una rectificación, precisar lo que sabe sin asumir datos sugeridos.
   if(/me (?:equivoc|he equivocado|corrijo)|rectifico|entendi(?:do)? mal|entendido mal|repitam|me lo (?:repite|aclara)|puede repetir|debo anotar|que anoto|que me (?:dijo|decia)/.test(q)
      && !/avis|llam|contact|moviliz|envi|comprob|verific/.test(q))return aclaraciones[id]||base(p)
   if(id==='ESC-6-10'&&/funciona|al pulsar|responde/.test(q)&&!/cuesta|poner|colocar|ajust/.test(q))return 'El pulsador funciona bien.'
   if(id==='ESC-6-01'&&/camina|andar|andador|movilidad|desplaza/.test(q))return 'Camino despacio con el andador.'+(/teme|miedo|temor/.test(q)?' Me da miedo volver a caerme.':'')
   if(id==='ESC-6-01'&&/alguien|apoyo|ayudarle/.test(q)&&!/avis|llam/.test(q))return 'Ahora estoy sola. Elena viene esta tarde.'
   if(id==='ESC-6-04'&&/cambio|novedad|rutina|algo nuevo/.test(q))return 'Hoy he salido a pasear. Eso es lo que puedo contarle de hoy.'
   if(id==='ESC-6-07'&&/oye|escucha|entiende|sonido/.test(q))return 'Sí, ya le oigo por el terminal.'
   if((id==='ESC-6-08'||id==='ESC-6-09')&&/puede hablar|puede atender|viene bien|buen momento|podemos hablar|tiene tiempo/.test(q))return 'Sí, ahora puedo hablar.'
   if(id==='ESC-6-12'&&/apoyo|ayud|necesit/.test(q))return 'Ahora estoy más tranquila. Podemos hablar de la ayuda que necesito.'
   const detalle=lenguaje.precisar(a,p,q)
   if(detalle)return detalle
   if(id==='ESC-1-01'&&/^¿?esta (?:usted )?en el bano[?.!]*$/.test(q))return 'Sí, estoy en el suelo del baño.'
   const matiz=matices[id]
   if(matiz&&matiz[0].test(q))return matiz[1]
   const persona=memoriaDialogo.identidad(a,q,id)
   if(persona)return persona
   const pacto=!gestion&&memoriaDialogo.acuerdo(a,q,id)
   if(pacto)return pacto
   if(id==='ESC-8-01'&&/oye|escucha|voz|audio/.test(q))return 'Le oigo muy bajo. Hable despacio, por favor.'
   if(id==='ESC-5-03'&&/oye|escucha|voz|audio/.test(q))return 'Le oigo a ratos. Se sigue cortando.'
   if(/me (?:oye|escucha)(?: bien)?[?!. ]*$/.test(q)&&!/(pasado|ocurrido|sucedido|duele)/.test(q))return 'Sí, le oigo.'
   if(/^(hola|buenos dias|buenas tardes|buenas noches)[!.,? ]*$/.test(q))return 'Hola, le escucho.'
   if(/(?:su|sus) (?:llaves|telefono|telefonos|hijo|hija|contacto|domicilio|casa)/.test(q)){
     if(id==='ESC-2-07'&&/llaves/.test(q))return 'He perdido mis llaves. La persona que tiene copia no contesta.'
     if(id==='ESC-1-02'&&/telefono/.test(q)&&/hija|elena/.test(q))return 'Tienen el teléfono de mi hija en mis datos.'
     if(id==='ESC-1-02'&&/hija/.test(q)&&/como se llama|nombre|quien es/.test(q))return 'Mi hija se llama Elena.'
   }
   if(id==='ESC-6-02'&&/domicili|visita|dia|fecha|hora|cuando/.test(q))return agenda[id]
   if(id==='ESC-3-04'&&/compan|quedarse|miedo/.test(q))return 'Me preocupa quedarme sin compañía cuando se vaya la persona que me ayuda.'
   const concreto=dato(p,q)||profileQuestion(a,q,id)
   if(concreto)return concreto
   if(/me (?:equivoc|he equivocado|corrijo)|rectifico|entendi(?:do)? mal|entendido mal|repitam|me lo (?:repite|aclara)|puede repetir|debo anotar|que anoto|que me (?:dijo|decia)/.test(q))return base(p)
   if(/(?:me comento que|me dice que|por lo que me cuenta|parece que|entonces|entiendo que|doy por hecho|apunto que|anoto que|es decir|o sea que|segun me|me confirma que|me (?:dijo|ha dicho) que|verdad\?|cierto\?)/.test(q))return base(p)
   if(lenguaje.abierta(p,q)){
     a.disclosed=true
     if(conIA)return
     return base(p)
   }
   if(/como se llama su |cual es su numero|telefono de |nombre de su |a que hora exacta/.test(q))return 'No sabría decírselo.'
   if(!conIA){
     if(!a.disclosed&&!q.includes('?')){a.disclosed=true;return base(p)}
     const apoyo=expresion.continuar(a,p,q)||lenguaje.apoyo(a,p,q)
     if(apoyo)return apoyo
     const topics=[/donde|ubicacion|sitio|lugar|habitacion|domicilio|casa|dentro|fuera|suelo|portal|puerta|pasillo|cocina|dormitorio|terraza|bano/,/dolor|duele|molest|sangr|cort|respir|aire|mareo|herida|quem|brazo|cadera|pierna|golpe|cabeza/,/apoyo|ayuda|familia|pareja|sola|solo|nadie|acompan|hijo|hija|cuidadora|alguien/,/sentir|siente|angustia|asust|miedo|triste|preocup|hablar|escuch|nervio/,/terminal|equipo|pulsador|dispositivo|aparato|funciona|bateria|aviso|comunicador/,/\bhora\b|cuando|hoy|manana|ayer|tiempo|rato|visita|cita|tarde|minutos|seguimiento/]
     const text=base(p)
     const matches=text.split(/(?<=[.!?])\s+/).filter(line=>topics.some(group=>group.test(q)&&group.test(norm(line))))
     if(matches.length)return matches.join(' ')
   }
 }
 // Se ofrecen frases completas para no separar negaciones de sus referentes.
 function opciones(p,q){
   if(!p||!aclaraciones[p.id]||!lenguaje.abierta(p,q))return
   const texto=base(p)
   const opciones=[texto,aclaraciones[p.id]]
   return [...new Set(opciones)]
 }
 return {respuesta,base,opciones}
})()
