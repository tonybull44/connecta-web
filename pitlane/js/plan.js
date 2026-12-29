/* CONNECTA — el plan que se entrega al final. Texto con reglas fijas y las respuestas de la persona; aquí se edita todo.
   Uso: Plan.html(datos) devuelve el HTML; Plan.huecos(datos) devuelve los tres pendientes. */
window.Plan = (function () {
  'use strict';
  var P = ['Dirección', 'Finanzas', 'Equipo', 'Sistemas', 'Ventas', 'Oferta', 'Comunicación', 'Operación'];
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); }, usd = function (n) { return fmt(n) + ' USD'; };
  var T = function (a, b, h) { h = h || 'h2'; return '<' + h + '><span>' + a + '</span> ' + b + '</' + h + '>'; };

  /* una frase por pieza según lo que respondió */
  var DICE = {
    explica: ['Te cuesta decir qué vendes.', 'Lo que vendes se entiende unos días sí y otros no.', 'Casi siempre se entiende lo que vendes.', 'Dices lo que vendes en una frase.'],
    vuelven: ['Casi nadie vuelve.', 'Algunos vuelven.', 'La mitad vuelve.', 'Casi todos vuelven.'],
    origen: ['Casi no llegan clientes.', 'Llegan por recomendación.', 'Llegan por recomendación y algo de redes.', 'Los buscas con un sistema.'],
    publica: ['Casi nunca publicas.', 'Publicas cuando puedes.', 'Publicas cada semana.', 'Publicas varias veces por semana.'],
    seguimiento: ['A quien no contesta, nadie le escribe.', 'Al resto le escribes si te acuerdas.', 'Al resto le escribes una vez.', 'Al resto le das seguimiento.'],
    guarda: ['Todo está en tu cabeza.', 'Todo está en WhatsApp.', 'Todo está en hojas de cálculo.', 'Todo está en un sistema.'],
    celular: ['Una semana sin celular y se para todo.', 'Sin tu celular se para casi todo.', 'Sin tu celular sigue, con retraso.', 'Sin tu celular funciona igual.'],
    capacidad: ['Si entran diez clientes, no hay quién los atienda.', 'Si entran diez clientes, entra el desorden.', 'Podrías atender a casi todos los que lleguen.', 'Puedes atender a más clientes sin problema.'],
    equipo: ['Todo el trabajo lo haces tú.', 'Alguien te ayuda a ratos.', 'Tienes equipo, pero te pregunta todo.', 'Tu equipo decide sin esperarte.'],
    queda: ['Ya pagado todo, casi no te queda nada.', 'Ya pagado todo, te queda menos de la quinta parte.', 'Ya pagado todo, te queda una parte razonable.', 'Ya pagado todo, te queda una buena parte.'],
    urgencias: ['Toda tu semana se va en urgencias.', 'Casi toda tu semana se va en urgencias.', 'La mitad de tu semana se va en urgencias.', 'Casi nada de tu semana se va en urgencias.']
  };
  var POR = [['celular', 'urgencias'], ['queda'], ['equipo'], ['guarda'], ['seguimiento'], ['explica'], ['origen', 'publica'], ['vuelven', 'capacidad']];
  function dice(k, a) { var o = POR[k].filter(function (q) { return a[q] != null; }).map(function (q) { return DICE[q][a[q]]; }); if (k === 4 && a.piden && a.si != null) o.unshift('Preguntan ' + a.piden + ' y compran ' + a.si + '.'); if (k === 4 && a.piden === 0) o = []; return o.join(' ') || 'Con tus respuestas todavía no se puede evaluar. Lo vemos en tu llamada.'; }

  /* un arreglo completo por pieza */
  var ARR = [
    { t: ['No te faltan horas.', 'Te sobran decisiones.'],
      i: function (a) { return (a.urgencias != null && a.urgencias <= 1 ? 'Si la semana se va en urgencias, nadie está construyendo. ' : 'Tienes algo de aire: úsalo para soltar lo que no te necesita. ') + 'No se trata de organizarte mejor, sino de dejar de hacer algunas cosas.'; },
      p: [['Anota tres días tal como son', 'Qué hiciste y cuánto tardó. Sin ordenar y sin juzgar.'], ['Marca lo que no te necesita', 'Si otra persona lo haría igual con instrucciones, márcalo. Empieza por lo más fácil.'], ['Aparta dos bloques fijos', 'Dos espacios por semana para mejorar el negocio, con hora en el calendario como si fuera un cliente.']],
      g: function () { return 'A partir de esta semana contesto mensajes a las [hora] y a las [hora]. Si es urgente, escribe la palabra URGENTE y qué necesitas. Así te respondo mejor.'; }, gt: 'Aviso para tus clientes',
      b: 'Llega el viernes y tus dos bloques ocurrieron.',
      s: [['Mira en qué se va', ['Anota tres días completos', 'Marca cinco tareas que no te necesitan', 'Avisa tus horarios de respuesta']], ['Suelta la primera', ['Escribe cómo se hace la más fácil', 'Entrégala y revisa solo el resultado', 'Protege tus dos bloques en el calendario']]],
      h: ['Qué decisiones puedes soltar', 'Sé que casi todo pasa por ti, pero no qué decisiones podría tomar otra persona desde mañana.'], n: ['Contratar con prisa', 'Sin pasos escritos, la persona nueva te va a preguntar todo. Primero escribe una tarea.'] },
    { t: ['Vender más', 'no siempre deja más.'],
      i: function (a) { return (a.ingreso ? 'Entran ' + usd(a.ingreso) + ' al mes. ' : '') + 'Lo que importa es cuánto queda después de pagar lo que cuesta entregar, vender y sostener el negocio.'; },
      p: [['Separa tres números', 'Lo que entra, lo que cuesta entregar y los gastos fijos. Una hoja basta.'], ['Calcula cuánto deja cada venta', 'Precio menos lo que cuesta entregarla, con tus horas incluidas.'], ['Revisa el servicio que menos deja', 'Súbele el precio, hazlo más simple o deja de ofrecerlo.']],
      g: function (a) { return 'Este mes entró [cantidad]. Entregar costó [cantidad]. Los gastos fijos fueron [cantidad]. Me quedaron [cantidad], que son [porcentaje] de cada venta.'; }, gt: 'Tu cierre del mes, para llenar',
      b: 'Sabes cuánto te deja una venta antes de aceptarla.',
      s: [['Mira tus números', ['Junta lo que entró y salió en tres meses', 'Separa el costo de entregar de los gastos fijos', 'Calcula cuánto te deja una venta']], ['Decide con ellos', ['Marca el servicio que menos deja', 'Ajusta un precio o simplifica una entrega', 'Fija un día del mes para el cierre']]],
      h: ['Cuánto cuesta entregar', 'Sé cuánto te queda, pero no qué servicio lo aporta y cuál lo consume.'], n: ['Gastar en crecer', 'Si cada venta deja poco, más ventas dan más trabajo, no más ganancia.'] },
    { t: ['Antes de sumar gente,', 'define funciones.'],
      i: function (a) { return (a.equipo === 0 ? 'Hoy haces todo tú. ' : a.equipo === 1 ? 'Alguien te ayuda, pero sin una función clara. ' : 'Tu equipo trabaja, pero espera tu respuesta para avanzar. ') + 'Delegar funciona cuando la otra persona sabe qué resultado se espera y qué puede decidir.'; },
      p: [['Lista lo que haces en una semana', 'Junta las tareas que se parecen: atender, preparar, entregar y cobrar.'], ['Escribe una función, no un puesto', 'Qué resultado debe dar, qué puede decidir sola y qué te consulta.'], ['Haz el relevo en tres pasos', 'Primero lo hace contigo, después lo revisas y al final solo ves el resultado.']],
      g: function () { return 'Tu función es [función]. El resultado que esperamos es [resultado], cada [día]. Puedes decidir sobre [decisiones]. Consúltame solo si [caso].'; }, gt: 'Una función clara, para llenar',
      b: 'Pasa una semana y nadie te pregunta algo que ya estaba escrito.',
      s: [['Define la primera función', ['Escribe todo lo que hiciste en la semana', 'Junta las tareas que se parecen', 'Elige la función que más tiempo te quita']], ['Haz el relevo', ['Escribe el resultado y qué puede decidir', 'Hazla una vez con la otra persona', 'Revisa el resultado, no cada paso']]],
      h: ['Quién podría ayudarte', 'Sé cómo se reparte el trabajo, pero no si ya hay alguien que pueda tomar una función.'], n: ['Contratar con prisa', 'Sin una función escrita, la persona nueva te va a preguntar todo. Primero define qué necesita resolver.'] },
    { t: ['Si solo tú lo sabes,', 'todavía no es un sistema.'],
      i: function (a) { return (a.guarda === 1 ? 'WhatsApp sirve para platicar, no para acordarse. ' : a.guarda === 0 ? 'Tu cabeza ya tiene bastante trabajo. ' : 'La información está guardada, pero todavía te necesita para moverse. ') + 'Empieza por un solo lugar donde cualquiera vea en qué va cada cliente.'; },
      p: [['Una lista con cuatro columnas', 'Nombre, qué quiere, en qué va y cuál es el siguiente paso con fecha.'], ['Guarda lo que repites', 'Las cinco respuestas que más escribes, listas para enviar. Eso ahorra tiempo desde el primer día.'], ['Automatiza al final', 'Cuando un paso ya funciona a mano dos semanas seguidas, entonces lo hace un agente.']],
      g: function () { return 'Cuando llegue un mensaje nuevo: 1. Salúdalo por su nombre. 2. Pregunta qué necesita y para cuándo. 3. Anótalo en la lista. 4. Pon fecha al siguiente paso. 5. Si pide precio, manda la respuesta guardada.'; }, gt: 'Tu primera instrucción escrita',
      b: 'Puedes no abrir el celular un día y al volver sabes qué pasó.',
      s: [['Saca todo de tu cabeza', ['Crea la lista con las cuatro columnas', 'Pasa ahí a tus clientes activos', 'Escribe tus cinco respuestas guardadas']], ['Pruébalo sin ti', ['Escribe los pasos de tu tarea más repetida', 'Que otra persona la haga con esos pasos', 'Apaga el celular medio día y revisa qué se detuvo']]],
      h: ['Qué se puede automatizar', 'Sé dónde guardas las cosas, pero no qué pasos repites igual todos los días.'], n: ['Comprar una herramienta cara', 'Una herramienta ordena lo que ya tiene pasos. Sin pasos, solo cambia el desorden de lugar.'] },
    { t: ['El silencio no es un no.', 'Es una duda.'],
      i: function (a, r) { return r.fuera > 0 ? 'De ' + a.piden + ' que preguntaron, ' + r.fuera + (r.fuera === 1 ? ' no compró' : ' no compraron') + '. Ya sabían de ti y ya querían algo. Es la venta más cercana que tienes.' : 'Quien pregunta ya dio el primer paso. Que siempre reciba el siguiente.'; },
      p: [['Haz la lista hoy', 'Todos los que preguntaron en los últimos 30 días: nombre, qué querían y en qué se quedó.'], ['Escríbeles en tres momentos', 'Al día siguiente, a la semana y al mes. Mensajes cortos y con una sola pregunta.'], ['Anota por qué no', 'Precio, tiempo, duda o no era para él. Cuando una razón se repite, ahí está el arreglo.']],
      g: function () { return 'Hola, [nombre]. Me quedé pensando en lo que me contaste de [su problema]. ¿Qué te faltó para decidirte: el precio, el momento o alguna duda? Si es una duda, te la resuelvo por aquí.'; }, gt: 'Mensaje para quien se quedó callado',
      b: 'Cada persona que pregunta tiene una respuesta anotada: sí, no o una fecha.',
      s: [['Rescata a quien ya preguntó', ['Haz la lista de los últimos 30 días', 'Escríbeles el mensaje, uno por uno', 'Anota cada respuesta y su motivo']], ['Deja fijo el seguimiento', ['Pon recordatorios: un día, una semana, un mes', 'Responde la duda que más se repite', 'Ofrece una llamada corta a quien dude']]],
      h: ['Por qué te dicen que no', 'Sé cuántos se van, pero no si es por precio, por momento o porque algo no quedó claro.'], n: ['Bajar el precio', 'Todavía no sabes si el precio es la razón. Pregunta primero; puede ser una duda.'] },
    { t: ['Si hay que explicarlo,', 'todavía no se vende.'],
      i: function (a) { return (a.vende ? 'Hoy lo dices así: «' + esc(a.vende) + '». ' : '') + 'Quien no te conoce necesita saber tres cosas: si es para él, qué va a cambiar y cómo empieza.'; },
      p: [['Elige a una sola persona', 'Piensa en el mejor cliente que has tenido. Escribe a qué se dedica y qué le dolía el día que te buscó.'], ['Escribe el antes y el después', 'Una línea para cómo llega y otra para cómo se va. Usa cosas que se puedan ver o contar.'], ['Ponle un primer paso con precio', 'Algo concreto, con principio, final y precio. Lo demás se ofrece después.']],
      g: function (a) { return 'Ayudo a [persona] que hoy [problema que se ve] a [resultado que se puede contar] en [tiempo]. Empezamos con [primer paso]' + (a.pago ? ' y cuesta ' + usd(a.pago) : ' y cuesta [precio]') + '.'; }, gt: 'Tu frase, para llenar',
      b: 'Se la dices a alguien de otro oficio y puede repetirla sin ayuda.',
      s: [['Escribe tu frase', ['Describe a tu mejor cliente en cinco líneas', 'Escribe el antes y el después', 'Llena la frase y léela en voz alta']], ['Pruébala con gente', ['Díselo a cinco personas y anota qué preguntan', 'Cambia la palabra que nadie entendió', 'Ponla en tu perfil y en tu WhatsApp']]],
      h: ['Quién te compra mejor', 'Sé qué vendes, pero no qué cliente te deja más y te da menos trabajo.'], n: ['Crear otro producto', 'Dos ofertas confusas venden menos que una clara. Primero que esta se entienda sola.'] },
    { t: ['No publiques más.', 'Repite mejor.'],
      i: function (a) { return (a.origen != null && a.origen <= 1 ? 'Dependes de que alguien te recomiende, y eso no lo controlas. ' : 'Ya hay gente que te ve, pero sin un mensaje fijo no te recuerda. ') + 'Un solo mensaje, repetido cada semana, hace ese trabajo.'; },
      p: [['Junta diez preguntas reales', 'Búscalas en tus chats. Lo que la gente ya te pregunta es tu mejor tema.'], ['Escoge un lugar y un día', 'Una sola red y un día fijo. Lo que cuenta es que vuelva a salir la semana siguiente.'], ['Termina siempre igual', 'La misma invitación en cada pieza, para que sepan qué hacer si les interesa.']],
      g: function () { return 'Muchos me preguntan [pregunta real]. La respuesta corta es [respuesta]. Lo que casi nadie revisa es [detalle]. Si te está pasando, escríbeme la palabra [palabra] y lo vemos.'; }, gt: 'Tu publicación, para llenar',
      b: 'Alguien que no conoces te escribe usando tus mismas palabras.',
      s: [['Junta tus temas', ['Saca diez preguntas de tus chats', 'Elige una red y un día fijo', 'Graba o escribe las dos primeras']], ['Publica y mide', ['Publica con la misma invitación al final', 'Anota quién escribe y qué dijo', 'Repite el tema que trajo más mensajes']]],
      h: ['Qué te preguntan más', 'Sé cada cuánto publicas, pero no qué tema te trae mensajes de compra.'], n: ['Abrir otra red', 'Con una que no tiene ritmo, dos se quedan a medias. Primero cuatro semanas seguidas en la misma.'] },
    { t: ['No es falta de ganas.', 'Es falta de pasos.'],
      i: function (a) { return (a.capacidad === 0 ? 'Vas al límite: si mañana llegan más clientes, alguien se queda sin atender. ' : a.capacidad === 1 ? 'Puedes con más, pero con desorden. ' : 'Tienes espacio para atender mejor. ') + 'Cuando cada cliente pasa por los mismos pasos, se ve dónde se atora el trabajo.'; },
      p: [['Dibuja el camino de un cliente', 'De la primera respuesta a la entrega. No más de cinco pasos.'], ['Encuentra dónde se junta la fila', 'Pon a cada cliente en su paso. El que tiene más gente es el primero que se arregla.'], ['Define cuándo está terminado', 'Una lista corta para cada paso. Si no está completa, no avanza.']],
      g: function () { return 'Hola, [nombre]. Hoy terminamos [paso]. Lo que sigue es [paso siguiente] y estará listo el [fecha]. De tu lado necesito [pendiente]. ¿Todo bien hasta aquí?'; }, gt: 'Mensaje entre un paso y otro',
      b: 'Puedes decir en diez segundos en qué paso va cada cliente.',
      s: [['Dibuja el camino', ['Escribe los pasos de tu última entrega', 'Pon a cada cliente activo en su paso', 'Marca dónde hay más gente detenida']], ['Quita el atasco', ['Haz la lista de «terminado» de ese paso', 'Avisa a cada cliente qué sigue y cuándo', 'Pregunta al terminar si quiere continuar']]],
      h: ['Cuántas horas lleva cada cliente', 'Sé si puedes atender a más, pero no cuánto tiempo toma cada entrega.'], n: ['Aceptar más clientes de golpe', 'Primero quita el atasco. Si no, los nuevos esperan y los de siempre se van.'] }
  ];

  function huecos(d) {
    var a = d.A, r = d.r, L = r.pend.filter(function (k) { return !(a.como === 3 && k !== 4); }).slice(0, 1).map(function (k) { return ['Cómo está ' + P[k], 'No tengo datos suficientes para evaluarlo, y no quiero suponerlo.']; });
    r.ord.slice(0, 2).forEach(function (k) { if (L.length < 2) L.push(ARR[k].h); });
    L.push(a.pago ? ['Qué incluyes por ' + usd(a.pago), 'Sé cuánto te pagan, pero no cuántas horas ni qué entregas a cambio.'] : ['Cuánto debería costar', 'Todavía no tengo un precio tuyo, así que no puedo hacer esa cuenta.']); return L;
  }
  /* cuántos clientes más hacen falta para su meta */
  function cuentas(a, r) { var pago = a.pago && a.como !== 3 ? a.pago : 0, dif = (a.meta || 0) - (a.ingreso || 0); return { faltan: pago && a.ingreso != null && dif > 0 ? Math.ceil(dif / pago) : 0, dif: dif, pago: pago, fuera: r.fuera }; }
  var CASA = [[0, 0], [2, 2], [0, 2], [1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
  function mapa(on) { return '<svg viewBox="0 0 76 64" class="mapa" aria-hidden="true"><path class="q" d="M4 1h45v21h23v41H4z"/>' + P.map(function (n, k) { return '<rect x="' + (7.5 + CASA[k][0] * 21) + '" y="' + (5 + CASA[k][1] * 19) + '" width="19" height="16" rx="2" class="s ' + (on[k] || '') + '"/>'; }).join('') + '</svg>'; }

  function html(d) {
    var a = d.A, r = d.r, s = r.s, o = r.ord, F = d.fotos || {}, c = cuentas(a, r), nom = esc(d.corto(a.nombre)) || 'Hola', h = '', k0 = o[0], k1 = o[1];
    var img = function (k, alt) { return F[k] ? '<img src="' + F[k] + '" alt="' + alt + '">' : ''; };
    var intro = r.fuera > 0 ? 'Cada mes ' + (a.piden === 1 ? 'te pide precio 1 persona' : 'te piden precio ' + a.piden + ' personas') + ' y ' + r.fuera + (r.fuera === 1 ? ' se va' : ' se van') + ' sin comprar. ' : a.piden === 0 ? 'Hoy todavía nadie te pide precio, así que el plan empieza por ahí. ' : '';
    intro += r.bajas ? 'Lo que más te frena hoy es ' + P[k0].toLowerCase() + '. Se arregla primero, porque los demás departamentos dependen de eso.' : 'Los departamentos que pudimos evaluar ya tienen luz. Este plan es para crecer sin que todo pase por ti.';
    h += '<section class="n hero">' + T(nom + ',', 'este es tu plan.', 'h1') + '<p>' + intro + '</p>' + img('todo', 'Tu escudería tal como está hoy, con el auto en su box') + '</section>';
    var bien = r.ord.filter(function (k) { return s[k] >= 50; }).sort(function (x, y) { return s[y] - s[x]; });
    h += '<section class="n">' + T('Tu negocio,', 'departamento por departamento.') + '<div class="total"><b>' + r.total + '</b><div><h3>Nota general</h3><p>' + r.madurez + '. Es el promedio de los ' + (8 - r.pend.length) + ' departamentos con datos' + (r.pend.length ? '; ' + (r.pend.length === 1 ? 'uno queda' : r.pend.length + ' quedan') + ' por validar' : '') + '.</p></div></div><div class="notas">' + r.ord.concat(r.pend).map(function (k) { return '<div class="' + (s[k] == null ? 'pen' : s[k] >= 50 ? 'luz' : '') + '"><h3>' + P[k] + '</h3><b>' + (s[k] == null ? 'Por validar' : s[k]) + '</b><p>' + dice(k, a) + '</p></div>'; }).join('') + '</div><p class="chico">La nota va de 0 a 100. Desde 50, el departamento tiene luz. Lo que no sabemos no baja tu nota.</p></section>';
    if (bien.length && r.bajas) h += '<section>' + T('Lo que ya tienes', 'a tu favor.') + bien.slice(0, 3).map(function (k) { return '<div class="no"><h3>' + P[k] + '</h3><p>' + dice(k, a) + '</p></div>'; }).join('') + '</section>';
    if (a.piden > 0 && a.si != null) {
      var tot = Math.min(100, a.piden), fch = ''; for (var i = 0; i < tot; i++) fch += '<i class="' + (i < a.si ? 's' : '') + '"></i>';
      h += '<section>' + (c.faltan ? T('Te ' + (c.faltan === 1 ? 'falta 1 cliente' : 'faltan ' + fmt(c.faltan) + ' clientes') + ' al mes.', r.fuera ? r.fuera + ' ya ' + (r.fuera === 1 ? 'te preguntó.' : 'te preguntaron.') : 'Todos los que preguntan compran.') : T(a.piden + (a.piden === 1 ? ' te pidió precio.' : ' te pidieron precio.'), a.si + (a.si === 1 ? ' te dijo que sí.' : ' te dijeron que sí.'))) + '<div class="fch" role="img" aria-label="' + a.si + ' de ' + a.piden + ' compraron">' + fch + '</div><p class="ley"><i class="s"></i>Compraron ' + a.si + (r.fuera ? '<i></i>Se fueron ' + r.fuera : '') + '</p>';
      h += c.faltan ? '<p>Quieres pasar de ' + usd(a.ingreso) + ' a ' + usd(a.meta) + ' al mes. A ' + usd(c.pago) + ' por cliente, son ' + fmt(c.faltan) + ' más. ' + (!r.fuera ? 'Necesitas que te conozca más gente.' : r.fuera >= c.faltan ? 'No necesitas más gente todavía: necesitas que más digan que sí.' : 'Una parte ya te preguntó; el resto tiene que conocerte.') + '</p>' : ''; h += '</section>';
    }
    [k0, k1].forEach(function (k, n) {
      var x = ARR[k]; h += (F[k] ? '<figure>' + img(k, P[k]) + '</figure>' : '') + '<section><p class="chico">' + (s[k] < 50 ? 'Arreglo ' : 'Mejora ') + (n + 1) + ': ' + P[k].toLowerCase() + '</p>' + T(x.t[0], x.t[1]) + '<p>' + x.i(a, r) + '</p><ol>' + x.p.map(function (q) { return '<li><h3>' + q[0] + '</h3><p>' + q[1] + '</p></li>'; }).join('') + '</ol><div class="guion"><p class="chico">' + x.gt + '</p><blockquote>' + x.g(a) + '</blockquote><button type="button" class="copia">Copiar</button></div><div class="bien"><p class="chico">Va bien si</p><p>' + x.b + '</p></div></section>';
    });
    var sem = function (n) { return n == null ? 'Por medir' : n / 4 < 1 ? '1 o menos' : n % 4 ? Math.floor(n / 4) + ' o ' + Math.ceil(n / 4) : n / 4; }, meta = c.faltan && a.si != null ? a.si + c.faltan : null, tasa = a.piden && a.si ? Math.max(.5, a.si / a.piden) : .5;
    h += '<section class="g">' + T('Cada viernes,', 'cuatro números.') + '<p>Diez minutos. Si uno no se mueve en dos semanas, ahí está el problema.</p><table><thead><tr><th>Por semana</th><th>Hoy</th><th>Meta</th></tr></thead><tbody>' + [['Te piden precio', sem(a.piden), meta ? fmt(Math.ceil(Math.max(a.piden, meta / tasa) / 4)) : 'Subir'], ['Se quedan sin respuesta', a.seguimiento === 3 ? '0' : 'Por contar', '0'], ['Te dicen que sí', sem(a.si), meta ? fmt(Math.ceil(meta / 4)) : 'Subir'], ['Te paga cada uno', c.pago ? usd(c.pago) : 'Por definir', c.pago ? usd(c.pago) + ' o más' : 'Un precio fijo']].map(function (f) { return '<tr><td>' + f.join('</td><td>') + '</td></tr>'; }).join('') + '</tbody></table>' + (meta ? '<p class="chico">La meta supone que te dice que sí ' + (tasa > .5 ? Math.round(tasa * 10) + ' de cada 10' : 'la mitad de quien pregunta') + '. Es una referencia, no una promesa.</p>' : '') + '</section>';
    var on = s.map(function (v) { return v >= 50 ? 'on' : ''; }), W = [[k0, ARR[k0].s[0]], [k0, ARR[k0].s[1]], [k1, ARR[k1].s[0]], [k1, ARR[k1].s[1]]];
    h += '<section class="n">' + T('Cuatro semanas,', 'dos departamentos.') + W.map(function (w, n) { on[w[0]] = 'ya'; var m = mapa(on); on[w[0]] = 'on'; return '<div class="sem">' + m + '<div><p class="chico">Semana ' + (n + 1) + ': ' + P[w[0]].toLowerCase() + '</p><h3>' + w[1][0] + '</h3>' + w[1][1].map(function (t, q) { return '<label><input type="checkbox" id="t' + n + q + '"><span>' + t + '</span></label>'; }).join('') + '</div></div>'; }).join('') + '</section>';
    var no = [ARR[k0].n, ARR[k1].n]; if (r.bajas && s[6] != null) no.unshift(['Pagar anuncios este mes', r.fuera > 0 ? 'Ya te preguntan ' + a.piden + ' y ' + r.fuera + ' no compran. Con más gente, se te irían más.' : 'Primero que lo que ya tienes funcione. Después, acelera.']);
    h += '<section>' + T('Lo que no haría', 'todavía.') + no.map(function (x) { return '<div class="no"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></div>'; }).join('') + '</section>';
    h += (F.alba ? '<figure>' + img('alba', 'La escudería completa, con el auto listo') + '</figure>' : '') + '<section class="n fin2">' + T('A tu plan le faltan', '3 huecos.') + '<p>Con tus respuestas no llego hasta ahí. Los cerramos juntos en tu llamada.</p><ul class="hue">' + huecos(d).map(function (x) { return '<li><h3>' + x[0] + '</h3><p>' + x[1] + '</p></li>'; }).join('') + '</ul><div class="ruta"><p class="chico">Por dónde empezar</p><b>' + d.ruta[0] + '</b><p>' + r.porque + '</p><p>' + d.ruta[1] + '</p>' + (r.luego ? '<p class="chico">Después: ' + d.RUTAS[r.luego][0] + '</p>' : '') + (r.aun ? '<p class="chico">Todavía no: ' + d.RUTAS[r.aun[0]][0] + '. ' + r.aun[1] + '</p>' : '') + '</div><div class="acc"></div><p class="pd"><b>P. D.</b> Hoy, una sola cosa: ' + PD[k0] + '</p></section>';
    return h + '<footer><p>Este plan se arma con reglas fijas y con lo que respondiste. Las cifras son una estimación para orientarte; no son garantía ni promesa de resultados.</p><p>CONNECTA, connectacreadores.com</p></footer>';
  }
  var PD = ['elige una decisión que mañana no vas a tomar tú y escribe quién la toma.', 'anota cuánto entró y cuánto salió esta semana. Son dos números.', 'escribe todo lo que hiciste hoy. Ahí está la primera función que puedes soltar.', 'escribe la respuesta que más repites y guárdala lista para enviar.', 'busca a la última persona que te pidió precio y se quedó callada, y escríbele.', 'cuéntale a alguien qué vendes, en una frase, y pídele que te la repita.', 'abre tus chats y copia la última pregunta que te hizo un cliente. Ese es tu primer tema.', 'escribe los pasos de tu última entrega, del primer mensaje al último.'];
  return { html: html, huecos: huecos };
})();
