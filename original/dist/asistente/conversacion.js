import {allowedStyles} from '../outfits/estilos-ocasion.js';
import {sourceStyles} from '../catalogo/fichas.js';
import {clothingSizes,shoeSizes,pantsSizes,outfitOccasions,validateAnswers,generateOutfit} from '../outfits/recomendador.js';
export const CHAT_PREFIX='outfitly-style-chat-v1:';
export const maxMessages=40;
export const maxMessageLength=600;
const normalized=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const occasionAdvice={
 entrevista:{title:'Para tu entrevista',text:'Una combinación sobria puede ayudarte a sentirte cómoda y preparada. Ajusta la formalidad al puesto y a la empresa.',tips:['Una blusa o camisa lisa con pantalón recto es un buen punto de partida.','Prueba mocasines o zapatos cerrados cómodos; los tacones son opcionales.','Elige accesorios discretos y prendas limpias, cuidadas y con las que puedas moverte.'],style:'elegante'},
 universidad:{title:'Para ir a la universidad',text:'Prioriza comodidad para las clases, los trayectos y las horas que pasarás fuera.',tips:['Combina un polo o una blusa cómoda con jeans o un pantalón que te permita moverte.','Unas zapatillas cómodas y una mochila práctica acompañan bien un día de clases.','Una camisa abierta o una casaca ligera te permite adaptar el look a distintos espacios.'],style:'casual'},
 trabajo:{title:'Para tu jornada de trabajo',text:'Busca un equilibrio entre la presentación y la comodidad. El código de vestimenta de tu trabajo es la mejor referencia.',tips:['Una blusa o polo liso y un pantalón recto forman una base fácil de combinar.','Añade un blazer si el entorno es formal, o una capa ligera para una oficina más relajada.','Elige calzado cómodo para tu jornada y accesorios que no estorben tus tareas.'],style:'minimalista'},
 cita:{title:'Para tu cita',text:'Elige algo que se sienta como tú y que funcione con el lugar y el plan.',tips:['Puedes combinar una blusa con falda o pantalón, o elegir un vestido cómodo.','Un accesorio que te guste puede ser el punto de atención sin recargar la combinación.','Adapta el calzado al paseo, restaurante o actividad que tengas en mente.'],style:'romantico'},
 graduacion:{title:'Para tu graduación',text:'Una combinación elegante y cómoda te permitirá disfrutar de la ceremonia y la celebración.',tips:['Un vestido, un conjunto sastre o una blusa con pantalón de vestir pueden funcionar.','Revisa el código de vestimenta del evento y prueba cómo se ve con la toga, si la usarás.','Elige calzado que puedas llevar durante varias horas; la altura no es obligatoria.'],style:'elegante'},
 noche:{title:'Para tu salida',text:'El lugar y la actividad te ayudarán a elegir cuánta formalidad o protagonismo quieres darle al outfit.',tips:['Prueba un top con pantalón o falda, o un vestido que te permita moverte con comodidad.','Equilibra una prenda protagonista con complementos más sencillos.','Piensa en el recorrido y el tiempo de pie antes de elegir el calzado.'],style:'urbano-chic'},
 casual:{title:'Para tu día a día',text:'Una base sencilla te permite combinar con facilidad y adaptarte a tus planes.',tips:['Un polo o una blusa con pantalón, jeans o falda es una opción versátil.','Repite colores que te guste usar y añade un accesorio para dar un toque personal.','Prioriza prendas y calzado cómodos para las actividades de tu día.'],style:'minimalista'},
 playa:{title:'Para un día de playa',text:'Prioriza prendas ligeras, comodidad y protección del sol.',tips:['Un vestido fresco o una camisa ligera con shorts funciona para el trayecto y los paseos.','Elige sandalias cómodas y un bolso práctico para llevar tus cosas.','Lleva sombrero, agua y protección solar; adapta la ropa al viento y al plan.'],style:'verano'},
};
const occasionPatterns={entrevista:/\bentrevista\b/,universidad:/\b(universidad|universitario|universitaria|clases|facultad|campus)\b/,trabajo:/\b(trabajo|oficina|laboral)\b/,cita:/\b(cita|romantica|romantico)\b/,graduacion:/\b(graduacion|graduarme|ceremonia de grado)\b/,noche:/\b(fiesta|salida|noche|discoteca|concierto)\b/,casual:/\b(dia a dia|diario|a diario|hacer compras|pasear)\b/,playa:/\b(playa|balneario)\b/};
const stylePatterns={minimalista:/\b(minimalista|sencillo|sencilla|sobrio|sobria)\b/,urbano:/\b(urbano|urbana|street)\b/,elegante:/\b(elegante|formal|profesional)\b/,casual:/\b(casual|relajado|relajada|informal)\b/,'urbano-chic':/\burbano chic\b/,verano:/\bestilo (?:de )?verano\b/,romantico:/\bestilo romantic[oa]\b/,coquette:/\bcoquette\b/,fiesta:/\bestilo (?:de )?fiesta\b/,boho:/\bboho\b/};
const climates=['','frio','calor','lluvia'];
export const climateLabels={frio:'Frío',calor:'Calor',lluvia:'Lluvia'};
export class AssistantError extends Error {constructor(message,field='message'){super(message);this.fields={[field]:message};}}
const validSize=(value,list)=>list.includes(value)?value:'';
export function initialChat(profile={}){
 return {context:{occasion:'',style:'',clothingSize:validSize(profile.sizes?.top,clothingSizes),shoeSize:validSize(profile.sizes?.shoes,shoeSizes),pantsSize:validSize(profile.sizes?.bottom,pantsSizes),budget:Number.isFinite(profile.budget)&&profile.budget>=0&&profile.budget<=99999.99?profile.budget:null,climate:''},messages:[]};
}
export function validateContext(values){
 const c={occasion:values.occasion??'',style:values.style??'',clothingSize:values.clothingSize??'',shoeSize:values.shoeSize??'',pantsSize:values.pantsSize??'',budget:values.budget===''||values.budget==null?null:Number(values.budget),climate:values.climate??''};
 if(c.occasion&&!Object.hasOwn(outfitOccasions,c.occasion))throw new AssistantError('Elige una ocasión disponible.','occasion');
 if((c.occasion&&!allowedStyles(c.occasion).includes(c.style))||(!c.occasion&&c.style))throw new AssistantError('Elige un estilo compatible con tu ocasión.','style');
 for(const [field,list] of [['clothingSize',clothingSizes],['shoeSize',shoeSizes],['pantsSize',pantsSizes]])if(c[field]&&!list.includes(c[field]))throw new AssistantError('Revisa la talla elegida.',field);
 if(c.budget!==null&&(!Number.isFinite(c.budget)||c.budget<0||c.budget>99999.99||Math.abs(c.budget*100-Math.round(c.budget*100))>1e-6))throw new AssistantError('El máximo debe estar entre S/ 0.00 y S/ 99,999.99, con hasta dos decimales.','budget');
 if(!climates.includes(c.climate))throw new AssistantError('Elige una condición disponible.','climate');
 return c;
}
export const missingContext=c=>!c.occasion?'occasion':!c.clothingSize?'clothingSize':!c.shoeSize?'shoeSize':null;
const styleFor=(occasion,current,profile)=>allowedStyles(occasion).includes(current)?current:(profile?.styles||[]).find(s=>allowedStyles(occasion).includes(s))||occasionAdvice[occasion].style;
function notNegated(text,index){return !/\b(?:no|ni)\s+(?:(?:tengo|voy|a|una|un|es|para|ire|quiero|la|el)\s+){0,5}$/.test(text.slice(Math.max(0,index-50),index));}
function occasionsIn(text){
 const body=text.replace(/\bestilo (?:de )?(?:fiesta|romantico|romantica)\b/g,'');
 const result=Object.entries(occasionPatterns).filter(([,regex])=>{const m=regex.exec(body);return m&&notNegated(body,m.index);}).map(([id])=>id);
 return result.includes('entrevista')?result.filter(id=>id!=='trabajo'):result;
}
export function interpretMessage(message,context){
 const text=normalized(message),patch={},issues=[];
 const occasions=occasionsIn(text);
 if(occasions.length===1)patch.occasion=occasions[0];
 let styles=Object.entries(stylePatterns).filter(([,regex])=>{const m=regex.exec(text);return m&&notNegated(text,m.index);}).map(([id])=>id);
 if(styles.includes('urbano-chic'))styles=styles.filter(id=>id!=='urbano');
 if(styles.length===1)patch.style=styles[0];
 if(styles.length>1)issues.push('Elige primero un estilo para orientar esta combinación. Puedes cambiarlo después.');
 if(/\bfrio\b|\bhace fresco\b/.test(text))patch.climate='frio';
 else if(/\bcalor\b|\bhace sol\b/.test(text))patch.climate='calor';
 else if(/\b(lluvia|llueve|llover)\b/.test(text))patch.climate='lluvia';
 const clothes=text.match(/\b(?:talla(?: de ropa)?|ropa|blusa|camisa)\s*(?:es|en|de|soy|talla)?\s*(xxl|xl|xs|s|m|l)\b/)||text.match(/^(xxl|xl|xs|s|m|l)$/);
 const shoes=text.match(/\b(?:calzo|calzado|zapatos|zapatillas)\s*(?:talla|es|de|en|numero)?\s*(\d+)\b/);
 const pants=text.match(/\bpantal(?:on|ones)\s*(?:talla|es|de|en|numero)?\s*(\d+)\b/);
 const bare=text.match(/^(?:talla\s+)?(\d{2})$/);
 if(clothes){const value=clothes[1].toUpperCase();if(clothingSizes.includes(value))patch.clothingSize=value;}
 if(shoes){if(shoeSizes.includes(shoes[1]))patch.shoeSize=shoes[1];else issues.push('Elige una talla de calzado entre 35 y 46.');}
 if(pants){if(pantsSizes.includes(pants[1]))patch.pantsSize=pants[1];else issues.push('Revisa la talla numérica de pantalón en Ajustar preferencias.');}
 if(bare&&!shoes&&!pants){if(missingContext(context)==='shoeSize'&&shoeSizes.includes(bare[1]))patch.shoeSize=bare[1];else issues.push('¿Ese número corresponde al calzado o al pantalón? Escribe, por ejemplo, «calzo 38» o «pantalón 30».');}
 if(/\bsin (?:limite|maximo|presupuesto)\b|\bno tengo (?:un )?limite\b/.test(text))patch.budget=null;
 else {
  const amount=text.match(/s\s*\/\.?\s*(-?\d+(?:[.,]\d+)?)/)||text.match(/(-?\d+(?:[.,]\d+)?)\s*soles\b/)||text.match(/\b(?:presupuesto|maximo|hasta|menos de|no mas de)\s*(?:(?:de|es|son|tengo)\s+)*(-?\d+(?:[.,]\d+)?)/);
  if(amount){const value=Number(amount[1].replace(',','.'));if(value<0||value>99999.99||Math.abs(value*100-Math.round(value*100))>1e-6)issues.push('El presupuesto debe ser un importe no negativo con hasta dos decimales.');else patch.budget=value;}
 }
 return {patch,issues,occasions};
}
export function guidance(context){
 const c=context,missing=missingContext(c),advice=occasionAdvice[c.occasion];
 if(!advice)return {role:'assistant',text:'Cuéntame para qué ocasión buscas vestirte. Puedo orientarte para una entrevista, la universidad, el trabajo, una cita, una graduación, una salida, tu día a día o la playa.',tips:[],suggestions:['Tengo una entrevista de trabajo','Voy a la universidad','Voy al trabajo','Tengo una cita']};
 const extra={frio:'Si esperas frío, añade una capa que puedas quitarte al entrar; una casaca o abrigo puede complementar la base.',calor:'Si esperas calor, busca tejidos ligeros y una silueta cómoda. Revisa el material de cada prenda antes de elegir.',lluvia:'Si esperas lluvia, piensa en una capa protectora y calzado adecuado para superficies mojadas. Revisa sus características; no asumimos que una prenda sea impermeable.'};
 return {role:'assistant',text:`${advice.title}: ${advice.text} ${nextQuestion(c)}`,tips:[...advice.tips,...(extra[c.climate]?[extra[c.climate]]:[])],suggestions:missing==='clothingSize'?['Talla XS','Talla S','Talla M','Talla L','Talla XL']:missing==='shoeSize'?['Calzo 36','Calzo 37','Calzo 38','Calzo 39','Calzo 40']:['Hace frío','Hace calor','Máximo S/ 150','Sin límite']};
}
const nextQuestion=c=>missingContext(c)==='clothingSize'?'¿Qué talla de ropa usas? Así podremos buscar prendas disponibles para ti.':missingContext(c)==='shoeSize'?'¿Qué talla de calzado usas? Puedes escribir «calzo 38».':'Revisa la propuesta del catálogo. Si hay una combinación disponible, puedes abrirla en Ver mi outfit y revisar cada prenda antes de guardar o comprar.';
const append=(chat,user,reply,context)=>({context,messages:[...chat.messages,{role:'user',text:user},reply].slice(-maxMessages)});
export function respond(chat,message,profile={}){
 const text=String(message??'').trim();if(!text||text.length>maxMessageLength)throw new AssistantError('Escribe un mensaje de 1 a 600 caracteres.');
 const {patch,issues,occasions}=interpretMessage(text,chat.context);
 if(occasions.length>1)return append(chat,text,{role:'assistant',text:'Veo más de una ocasión. ¿Cuál quieres priorizar para esta combinación?',tips:[],suggestions:occasions.map(id=>outfitOccasions[id])},{...chat.context,occasion:'',style:''});
 let c={...chat.context,...patch};
 if(c.occasion){
  if(patch.style&&!allowedStyles(c.occasion).includes(patch.style)){issues.push(`Ese estilo no está disponible para ${outfitOccasions[c.occasion]}. Podemos orientar el look con los estilos que ves en Ajustar preferencias.`);c.style=styleFor(c.occasion,chat.context.style,profile);}
  else c.style=styleFor(c.occasion,c.style,profile);
 }else c.style='';
 c=validateContext(c);
 const reply=guidance(c),recognized=Object.keys(patch).length>0;
 if(recognized&&c.occasion&&!patch.occasion){
  const ack=[];
  if(patch.clothingSize)ack.push(`Talla de ropa ${c.clothingSize}.`);
  if(patch.shoeSize)ack.push(`Calzado ${c.shoeSize}.`);
  if(patch.pantsSize)ack.push(`Pantalón ${c.pantsSize}.`);
  if(Object.hasOwn(patch,'budget'))ack.push(c.budget===null?'Buscaremos sin un máximo de precio.':`Buscaremos prendas por un máximo total de S/ ${c.budget.toFixed(2)}, sin envío.`);
  if(patch.style)ack.push(`Tomamos en cuenta el estilo ${sourceStyles[c.style]}.`);
  if(patch.climate)ack.push('Tendremos en cuenta la condición que nos indicaste.');
  reply.text=ack.join(' ')+' '+nextQuestion(c);reply.tips=patch.climate?reply.tips.slice(-1):[];
 }
 if(issues.length)reply.text=issues.join(' ')+' '+(c.occasion?reply.text:'Elige también tu ocasión para comenzar.');
 else if(!recognized&&/^gracias\b/.test(normalized(text))){reply.text='¡Con gusto! Puedes ajustar tu plan cuando quieras. '+(c.occasion?nextQuestion(c):'Cuéntame tu próxima ocasión.');reply.tips=[];}
 else if(!recognized&&chat.messages.length){reply.text='Puedo ayudarte con ocasión, estilo, tallas, presupuesto y consejos para frío, calor o lluvia. '+(c.occasion?'Por ejemplo: «más casual», «calzo 38» o «máximo S/ 150».':reply.text);reply.tips=[];}
 if(issues.length&&c.occasion)reply.suggestions=allowedStyles(c.occasion).map(id=>'Estilo '+sourceStyles[id]);
 return append(chat,text,reply,c);
}
export function updateChatContext(chat,values){
 const c=validateContext(values);return append(chat,'Actualicé mis tallas y preferencias para esta consulta.',guidance(c),c);
}
export function assistantRecommendation(pool,context){
 if(missingContext(context))return null;
 const answers=validateAnswers({...context,styles:[context.style]});
 // Exact matches only. Never silently widen style, occasion, sizes or budget in the chat.
 return generateOutfit(pool.filter(p=>!p.unavailable&&!p.owned),answers);
}
// Keep the pending user turn in the shared chat so closing, changing view or F5
// cannot duplicate or lose its eventual response. The delay is presentation only.
export function beginAssistantReply(chat,message,profile={},options={}){
 if(chat.pending)throw new AssistantError('Espera la respuesta antes de enviar otro mensaje.');
 const next=respond(chat,message,profile),at=options.now??Date.now();
 return {...chat,messages:next.messages.slice(0,-1),pending:{id:options.id??crypto.randomUUID(),text:String(message).trim(),at,dueAt:at+1200+Math.min(800,String(message).trim().length*10)}};
}
export function completeAssistantReply(chat,id,profile={},now=Date.now()){
 if(!chat.pending||chat.pending.id!==id||now<chat.pending.dueAt)return chat;
 return respond({context:chat.context,messages:chat.messages.slice(0,-1)},chat.pending.text,profile);
}
function validPending(p,messages){return p&&typeof p.id==='string'&&/^[a-z0-9-]{1,100}$/i.test(p.id)&&typeof p.text==='string'&&p.text.trim()===p.text&&p.text.length>0&&p.text.length<=maxMessageLength&&Number.isSafeInteger(p.at)&&p.at>=0&&Number.isSafeInteger(p.dueAt)&&p.dueAt-p.at>=1200&&p.dueAt-p.at<=2000&&messages.at(-1)?.role==='user'&&messages.at(-1)?.text===p.text;}
export function createChatStore({storage,getActor=()=> 'public'}={}){
 const store=storage||{getItem:k=>globalThis.sessionStorage.getItem(k),setItem:(k,v)=>globalThis.sessionStorage.setItem(k,v),removeItem:k=>globalThis.sessionStorage.removeItem(k)};
 const actor=()=>{const value=getActor();if(typeof value!=='string'||!/^(?:public|[a-z0-9-]+:usuario)$/.test(value))throw new AssistantError('Abre el asistente desde tu perfil de usuaria.');return value;};
 const key=()=>CHAT_PREFIX+actor();
 function read(){try{const raw=store.getItem(key());if(!raw)return null;const data=JSON.parse(raw);if(data.version!==1||data.actor!==actor()||!Array.isArray(data.messages)||data.messages.length>maxMessages||data.messages.some(m=>!['user','assistant'].includes(m?.role)||typeof m.text!=='string'||m.text.length>2500||m.tips!==undefined&&(!Array.isArray(m.tips)||m.tips.length>6||m.tips.some(t=>typeof t!=='string'||t.length>500))||m.suggestions!==undefined&&(!Array.isArray(m.suggestions)||m.suggestions.length>8||m.suggestions.some(t=>typeof t!=='string'||t.length>100))))throw Error();if(data.pending!==undefined&&!validPending(data.pending,data.messages))throw Error();return {context:validateContext(data.context),messages:data.messages,...(data.pending?{pending:data.pending}:{})};}catch{throw new AssistantError('No pudimos recuperar el chat de esta pestaña. Puedes empezar una conversación nueva.');}}
 return {read,key,write(chat){try{store.setItem(key(),JSON.stringify({version:1,actor:actor(),context:validateContext(chat.context),messages:chat.messages.slice(-maxMessages),...(chat.pending?{pending:chat.pending}:{})}));}catch{throw new AssistantError('El chat seguirá disponible mientras esta página esté abierta, pero no pudimos guardarlo para recargar.');}},clear(){try{store.removeItem(key());}catch{throw new AssistantError('No pudimos borrar la conversación guardada. Inténtalo de nuevo.');}}};
}
