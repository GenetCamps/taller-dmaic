/* A dónde llega cada decisión distinta en Green y Black. Todo es supuesto del curso: sirve para enseñar y ninguno ocurrió.
   Aquí no va ninguna cifra ni dato de los proyectos. En «destino», la llave es la escena y el número de la alternativa;
   si una alternativa no aparece, solo cuesta tiempo o dinero: no cambia el final. */

export const FINALES = {
  green: {
    lista: {
      fuegos: { titulo: 'Siguieron apagando fuegos', texto: 'Cada queja se contestó con un ajuste. El ajuste borró la huella del anterior, y la siguiente queja llegó igual.', leccion: 'Ajustar no es investigar. Primero se detienen a medir.' },
      culpa: { titulo: 'Culparon a una persona', texto: 'La operadora dejó de avisar lo que ve. El defecto siguió saliendo en todos los turnos.', leccion: 'Si la siguiente persona fallaría igual, la causa está en el proceso.' },
      gasto: { titulo: 'Mucho gasto y poca mejora', texto: 'Llegaron las piezas nuevas y la factura. El defecto bajó poco, porque la receta seguía sin validarse. La gerencia pide explicaciones.', leccion: 'Primero se demuestra la causa y después se gasta.' },
      ruido: { titulo: 'La mejora que era ruido', texto: 'El defecto bajó un mes y volvió. Al revisar, la medición variaba tanto que no se podía distinguir una mejora de una casualidad.', leccion: 'Medir bien va antes de analizar.' },
      general: { titulo: 'Buscaron una causa general', texto: 'Trataron toda la pieza por igual. El problema vivía en unas cuantas zonas y ahí siguió.', leccion: 'El lugar del defecto también es un dato.' },
      contaminado: { titulo: 'Un experimento que no se puede leer', texto: 'Las corridas se hicieron con prisa y las piezas no corresponden a lo que dice la hoja. Los efectos salieron mezclados y hay que repetirlo.', leccion: 'Ahorrar unos minutos puede costar el experimento entero.' },
      presion: { titulo: 'La compra que no sirvió', texto: 'Subieron la presión y compraron pieza nueva. El sello quedó igual y la apariencia empeoró.', leccion: 'Una sospecha fuerte no es evidencia. Se prueba.' },
      apariencia: { titulo: 'Cumple una cosa y falla en otra', texto: 'La pieza ya no se abre, pero el cliente la rechaza por cómo se ve.', leccion: 'Se optimizan varias respuestas a la vez, empezando por la que ve el cliente.' },
      papel: { titulo: 'La promesa que la planta no cumplió', texto: 'Le prometieron al cliente un número que ninguna pieza había dado. La planta no llegó, y ahora desconfía de lo que sigue.', leccion: 'Lo que calcula el modelo se confirma antes de prometerlo.' },
      copia: { titulo: 'Una receta para máquinas distintas', texto: 'Copiaron la receta a todas. En las que se calientan distinto el defecto subió, y hubo que dar marcha atrás.', leccion: 'Una receta no se copia: se valida en cada máquina.' },
      regresa: { titulo: 'El problema regresa en tres meses', texto: 'Cerraron sin confirmar ni controlar. El desgaste siguió su camino y nadie lo vio venir. El cliente vuelve a llamar.', leccion: 'Controlar es ver el cambio a tiempo y saber qué hacer.' }
    },
    destino: { 'G01.0': 'fuegos', 'G01.1': 'gasto', 'G02.1': 'copia', 'G03.0': 'fuegos', 'G03.1': 'culpa', 'G04.0': 'ruido', 'G04.1': 'ruido', 'G05.0': 'general', 'G05.1': 'ruido', 'G06.0': 'ruido', 'G06.1': 'ruido', 'G07.0': 'fuegos',
      'G08.0': 'gasto', 'G09.0': 'contaminado', 'G10.0': 'presion', 'G10.1': 'apariencia', 'G11.0': 'papel', 'G11.1': 'papel', 'G12.0': 'copia', 'G12.1': 'regresa', 'G13.0': 'regresa' }
  },
  black: {
    lista: {
      dispersos: { titulo: 'Mucho trabajo y la misma pérdida', texto: 'El equipo trabajó meses en lo que más se oía o en todo al mismo tiempo. La pérdida que dolía sigue abierta.', leccion: 'El proyecto se escoge por la pérdida, no por el ruido.' },
      prisa: { titulo: 'Una promesa sin tiempo', texto: 'No hubo tiempo para experimentar. Se ajustó a ojo, y cada turno terminó con su propia idea.', leccion: 'La fecha tiene que dejar tiempo para aprender.' },
      numero: { titulo: 'Nadie pudo decir si cumplió', texto: 'La junta se fue en discutir el número. Nadie pudo enseñar si el defecto bajó lo que se había prometido.', leccion: 'La meta y el resultado se dicen en la misma medida.' },
      gente: { titulo: 'Corrigieron en el lugar equivocado', texto: 'Se reentrenó a la gente, se pusieron más manos o se culpó al material. El defecto siguió, porque nace dentro del molde.', leccion: 'Antes de corregir, se demuestra dónde nace el defecto.' },
      uno: { titulo: 'Movieron un ajuste a la vez', texto: 'Cada ajuste por separado parecía no servir. Lo que mandaba era la combinación, y nadie la vio.', leccion: 'Las combinaciones solo se ven cuando se mueven juntas.' },
      ruido: { titulo: 'No saben si creerle al dato', texto: 'Corrieron el experimento sin probar la medición. Cuando un efecto no salió, nadie supo si era el molde o quien midió.', leccion: 'Primero se prueba la medición, después se gasta en puertas.' },
      respuesta: { titulo: 'Arreglaron una respuesta y rompieron otra', texto: 'El gasket quedó pegado y la puerta salió de su medida. El cliente rechaza por otro motivo.', leccion: 'Un solo molde tiene que cumplirles a todas las respuestas.' },
      molde: { titulo: 'El ajuste que falló en el siguiente molde', texto: 'Dieron por probado un efecto que estaba mezclado con otro. En el siguiente molde no funcionó y nadie sabe por qué.', leccion: 'Lo que está confundido se dice y se confirma.' },
      ciegos: { titulo: 'Se movió y nadie se enteró', texto: 'Un cambio de modelo movió el ajuste. Lo descubrieron hasta la descarga, con las piezas ya hechas.', leccion: 'Un buen ajuste necesita una señal que avise cuando se mueve.' },
      copia: { titulo: 'La carta copiada que no cerró igual', texto: 'Copiaron el ajuste a las otras máquinas. En los moldes de otro proveedor no cerró igual.', leccion: 'Se expande el método, no el número.' },
      isla: { titulo: 'Una máquina bien y las demás igual', texto: 'Cerraron con una sola máquina. El defecto sigue en las otras y la pérdida no baja lo prometido.', leccion: 'En Black se cambia el sistema, no una máquina.' }
    },
    destino: { 'B01.0': 'dispersos', 'B01.1': 'dispersos', 'B02.0': 'prisa', 'B02.1': 'numero', 'B03.0': 'gente', 'B03.1': 'gente', 'B04.0': 'gente', 'B05.0': 'uno', 'B05.1': 'respuesta', 'B06.0': 'ruido', 'B07.0': 'uno', 'B07.2': 'respuesta',
      'B08.0': 'molde', 'B08.1': 'molde', 'B08.2': 'respuesta', 'B09.0': 'respuesta', 'B10.2': 'ciegos', 'B11.0': 'numero', 'B11.1': 'numero', 'B12.0': 'copia', 'B12.1': 'isla' }
  }
};
