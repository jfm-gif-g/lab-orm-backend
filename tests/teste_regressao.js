import http from 'k6/http';
import { check } from 'k6';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: { checks: ['rate==1.0'] }, // 100% dos checks devem passar
};

// Helper: executa a query no Prisma Studio e já retorna os dados descompactados
function rpc(modelName, operation, args) {
  // Omitimos o schemaHash para evitar o PrismaClientSchemaDriftedError
  const res = http.post('http://localhost:5555/api', JSON.stringify({
    requestId: 1, channel: 'prisma', action: 'clientRequest',
    payload: { data: { modelName, operation, args } }
  }), { headers: { 'Content-Type': 'text/plain' } });

  try {
    const body = JSON.parse(res.body);
    return body.payload?.data || body.data?.response?.result || body.data || body;
  } catch {
    return {};
  }
}

export default function () {
  // 1. CREATE (Usuário com 2 tarefas)
  const user = rpc('User', 'create', {
    data: {
      name: 'Regressao Teste',
      email: `regressao_${Date.now()}@sec.org`,
      password: 'PassSecret123!',
      tasks: { create: [{ title: 'Tarefa 1', completed: false }, { title: 'Tarefa 2', completed: true }] }
    },
    include: { tasks: true }
  });
  check(user, { 'CREATE: Usuário e 2 tarefas criados': (u) => u && u.id && u.tasks?.length === 2 });

  // 2. READ (Buscar tarefas pendentes do usuário)
  const tasks = rpc('Task', 'findMany', { where: { userId: user.id, completed: false } });
  check(tasks, { 'READ: 1 tarefa pendente encontrada': (t) => Array.isArray(t) && t.length === 1 });

  // 3. UPDATE (Concluir a tarefa pendente)
  const taskId = user.tasks?.[0]?.id;
  const updated = rpc('Task', 'update', { where: { id: taskId }, data: { completed: true } });
  check(updated, { 'UPDATE: Tarefa marcada como completed=true': (t) => t.completed === true });

  // 4. DELETE & CASCADE (Deletar usuário e provar que tarefas sumiram)
  rpc('User', 'delete', { where: { id: user.id } });
  const remaining = rpc('Task', 'findMany', { where: { userId: user.id } });
  check(remaining, { 'DELETE: Tarefas filhas removidas em cascata': (t) => Array.isArray(t) && t.length === 0 });
}

export function handleSummary(data) {
  return {
    "tests/relatorios/relatorio_regressao.html": htmlReport(data),
    stdout: textSummary(data, { indent: " ", enableColors: true }),
  };
}
