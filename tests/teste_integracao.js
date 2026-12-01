import http from 'k6/http';
import { check } from 'k6';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: { checks: ['rate==1.0'], http_req_failed: ['rate==0'] },
};

// Helper: executa a operação no Prisma Studio e retorna os dados prontos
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
      name: 'Carlos Integracao',
      email: `integ_${Date.now()}@sec.org`,
      password: 'Pass123!',
      tasks: { create: [{ title: 'T1', completed: false }, { title: 'T2', completed: true }] }
    },
    include: { tasks: true }
  });
  check(user, { '1. CREATE: Usuário e 2 tarefas criados': (u) => u && u.id && u.tasks?.length === 2 });

  // 2. READ (Buscar tarefas pendentes integrando com o ID do usuário criado)
  const tasks = rpc('Task', 'findMany', { where: { userId: user.id, completed: false } });
  check(tasks, { '2. READ: 1 tarefa pendente encontrada': (t) => Array.isArray(t) && t.length === 1 });

  // 3. UPDATE (Concluir a tarefa do usuário)
  const updated = rpc('Task', 'update', { where: { id: user.tasks?.[0]?.id }, data: { completed: true } });
  check(updated, { '3. UPDATE: Tarefa alterada para concluída': (t) => t.completed === true });

  // 4. DELETE (Deletar usuário e validar cascata no SQLite)
  rpc('User', 'delete', { where: { id: user.id } });
  const orphan = rpc('Task', 'findMany', { where: { userId: user.id } });
  check(orphan, { '4. CASCADE: Nenhuma tarefa órfã restante': (t) => Array.isArray(t) && t.length === 0 });
}

export function handleSummary(data) {
  return {
    'tests/relatorios/relatorio_integracao.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}
