// seed.js — Script para poblar la base de datos con datos de prueba.
// El docente corre este script UNA SOLA VEZ antes del taller: node prisma/seed.js
// Crea 10 usuarios demo y 3 tickets por usuario, listos para que los alumnos practiquen.

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

// La contraseña base que usarán todos los alumnos.
// En un sistema real, cada usuario tendría su propia contraseña.
// Para el taller, simplificamos usando una sola para todos.
const PASSWORD_DEMO = 'Taller2026';
const SALT_ROUNDS = 10; // bcrypt recomienda entre 10 y 12 rondas de hashing

// Datos de los 10 alumnos demo.
// El docente puede cambiar los nombres pero los emails deben mantenerse consistentes.
const usersData = [
  { name: 'Alumno 01', email: 'alumno01@test.com' },
  { name: 'Alumno 02', email: 'alumno02@test.com' },
  { name: 'Alumno 03', email: 'alumno03@test.com' },
  { name: 'Alumno 04', email: 'alumno04@test.com' },
  { name: 'Alumno 05', email: 'alumno05@test.com' },
  { name: 'Alumno 06', email: 'alumno06@test.com' },
  { name: 'Alumno 07', email: 'alumno07@test.com' },
  { name: 'Alumno 08', email: 'alumno08@test.com' },
  { name: 'Alumno 09', email: 'alumno09@test.com' },
  { name: 'Alumno 10', email: 'alumno10@test.com' },
];

// Plantillas de tickets realistas.
// Usamos variedad de estados y prioridades para que los alumnos vean ejemplos reales.
const ticketTemplates = [
  {
    title: 'Error al iniciar sesión en el sistema ERP',
    description: 'El sistema muestra error 403 al intentar acceder con las credenciales correctas. El problema ocurre desde ayer en la mañana. Varios compañeros tienen el mismo problema.',
    status: 'OPEN',
    priority: 'HIGH',
  },
  {
    title: 'Solicitud de software Adobe Acrobat',
    description: 'Necesito instalar Adobe Acrobat Pro para editar documentos PDF en mi área. La licencia corporativa debería cubrir mi equipo según el contrato.',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
  },
  {
    title: 'Impresora del piso 3 sin tóner',
    description: 'La impresora HP LaserJet del piso 3 indica que el cartucho de tóner está vacío. Se necesita reposición urgente ya que es la única impresora del área de contabilidad.',
    status: 'CLOSED',
    priority: 'LOW',
  },
  {
    title: 'PC lenta al abrir Excel con macros',
    description: 'Mi computadora tarda más de 5 minutos en abrir archivos de Excel con macros habilitadas. Antes tardaba menos de 30 segundos. No hice ningún cambio en la configuración.',
    status: 'OPEN',
    priority: 'MEDIUM',
  },
  {
    title: 'No recibo correos desde cuentas externas',
    description: 'Desde el lunes no llegan correos enviados desde Gmail o Hotmail a mi cuenta corporativa. Los correos internos sí funcionan correctamente.',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
  },
  {
    title: 'Solicitud de segundo monitor',
    description: 'Para mejorar mi productividad en el área de diseño solicito un segundo monitor. Ya tengo el espacio en mi escritorio y el cable HDMI disponible.',
    status: 'OPEN',
    priority: 'LOW',
  },
  {
    title: 'VPN no conecta desde casa',
    description: 'Al intentar conectarme por VPN desde trabajo remoto aparece el error "Connection timeout". Esto me impide acceder a los sistemas internos de la empresa.',
    status: 'CLOSED',
    priority: 'HIGH',
  },
  {
    title: 'Actualización de Windows interrumpe trabajo',
    description: 'Mi PC reinicia automáticamente por actualizaciones de Windows en horario laboral, perdiendo el trabajo no guardado. Necesito que las actualizaciones sean programadas para la noche.',
    status: 'CLOSED',
    priority: 'MEDIUM',
  },
  {
    title: 'Acceso a carpeta compartida del departamento',
    description: 'Soy nuevo en el departamento de ventas y no tengo acceso a la carpeta compartida \\\\servidor\\ventas donde está la información de clientes que necesito para trabajar.',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
  },
  {
    title: 'Mouse inalámbrico con batería baja',
    description: 'El mouse inalámbrico que uso tiene la batería casi agotada y ya no responde bien. Necesito baterías AA de reemplazo o un mouse nuevo si no hay stock.',
    status: 'OPEN',
    priority: 'LOW',
  },
];

// Función auxiliar para obtener un elemento aleatorio de un arreglo.
// Se usa para asignar tickets variados a cada usuario.
function randomFrom(array) {
  return array[Math.floor(Math.random() * array.length)];
}

async function main() {
  console.log('\n🌱 Iniciando seed de la base de datos...\n');

  // Hashear la contraseña UNA SOLA VEZ y reutilizarla para todos los usuarios.
  // Nota: en producción real, cada usuario tendría su propio hash porque
  // bcrypt incluye un "salt" aleatorio — dos hashes del mismo password son distintos.
  // Pero para el seed, generamos uno por usuario para mayor autenticidad.
  console.log('🔐 Hasheando contraseñas...');

  const createdUsers = [];

  for (const userData of usersData) {
    // Hasheamos individualmente para que cada usuario tenga un hash único
    // aunque compartan la misma contraseña en texto plano
    const hashedPassword = await bcrypt.hash(PASSWORD_DEMO, SALT_ROUNDS);

    // upsert = UPDATE si existe, INSERT si no existe.
    // Esto permite correr el seed varias veces sin duplicar datos.
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: { name: userData.name, password: hashedPassword },
      create: {
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
      },
    });

    createdUsers.push(user);
    console.log(`  ✅ Usuario creado: ${user.email}`);

    // Crear 3 tickets para este usuario con datos variados.
    // Mezclamos las plantillas para que no todos tengan los mismos tickets.
    const selectedTemplates = [];
    const usedIndexes = new Set();

    while (selectedTemplates.length < 3) {
      const index = Math.floor(Math.random() * ticketTemplates.length);
      if (!usedIndexes.has(index)) {
        usedIndexes.add(index);
        selectedTemplates.push(ticketTemplates[index]);
      }
    }

    for (const template of selectedTemplates) {
      await prisma.ticket.create({
        data: {
          title: template.title,
          description: template.description,
          status: template.status,
          priority: template.priority,
          userId: user.id,
        },
      });
    }

    console.log(`     📋 3 tickets creados para ${user.name}`);
  }

  // Imprimir tabla de credenciales para que el docente las tenga a mano.
  // Esta tabla es la que el docente entrega a los alumnos al inicio del taller.
  console.log('\n' + '='.repeat(65));
  console.log('  TABLA DE CREDENCIALES PARA EL TALLER');
  console.log('='.repeat(65));
  console.log(
    '  Usuario         | Email                   | Contraseña'
  );
  console.log('-'.repeat(65));

  for (const user of usersData) {
    const name = user.name.padEnd(15);
    const email = user.email.padEnd(23);
    console.log(`  ${name} | ${email} | ${PASSWORD_DEMO}`);
  }

  console.log('='.repeat(65));
  console.log('\n✅ Seed completado exitosamente.');
  console.log(`   Total usuarios: ${usersData.length}`);
  console.log(`   Total tickets: ${usersData.length * 3}`);
  console.log('\n⚠️  IMPORTANTE: No compartir estas credenciales públicamente.');
  console.log('   Son solo para uso en el taller.\n');
}

// Llamamos a la función principal y manejamos errores.
// Si algo falla (ej: no hay conexión a la BD), el proceso termina con código 1.
main()
  .catch((error) => {
    console.error('\n❌ Error durante el seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    // Siempre cerramos la conexión a la BD al terminar,
    // incluso si hubo un error — buena práctica con Prisma.
    await prisma.$disconnect();
  });
