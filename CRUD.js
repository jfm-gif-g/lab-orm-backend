const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // [CÓDIGO MODIFICADO: Geração de e-mail dinâmico com timestamp para evitar erro de duplicidade (@unique) em testes repetidos]
  const uniqueEmail = `carlos_${Date.now()}@sec.org`;

  // CREATE (1:N transacional)
  const newUser = await prisma.user.create({
    data: {
      name: 'Carlos Silveira',
      email: uniqueEmail, // [CÓDIGO MODIFICADO: Utiliza a variável dinâmica em vez do valor fixo 'carlos@sec.org']
      password: 'SuperSecretPass123!',
      tasks: {
        create: [
          { title: 'Construir algoritmo inicial', completed: false },
          { title: 'Revisar anotações de Babbage', completed: true }
        ]
      }
    },
    include: { tasks: true }
  });
  console.log('Usuário Criado:', newUser);

  // READ com Filtro
  const tasks = await prisma.task.findMany({
    where: { 
      userId: newUser.id, // [CÓDIGO MODIFICADO: Isola a busca apenas para o usuário recém-criado]
      completed: false 
    },
    include: { user: true }
  });
  console.log('Tarefas Pendentes:', tasks);

  // UPDATE
  const updatedTask = await prisma.task.update({
    where: { id: tasks[0].id },
    data: { completed: true }
  });
  console.log('Tarefa Atualizada:', updatedTask);

  // DELETE
  await prisma.user.delete({
    where: { id: newUser.id } 
  });

  console.log('Usuário e tarefas associadas removidos via cascata.');  
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1); // [CÓDIGO MODIFICADO: Retorna exit code 1 para que o k6 e os testes detectem falhas reais]
  })
  .finally(async () => await prisma.$disconnect());
