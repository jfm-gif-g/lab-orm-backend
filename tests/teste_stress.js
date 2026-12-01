import http from 'k6/http';
import { sleep, check } from 'k6';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

// Configuração do Teste de Stress
export const options = {
  stages: [
    { duration: '30s', target: 20 },  // 1. Carga normal inicial
    { duration: '30s', target: 50 },  // 2. Acelerando a carga
    { duration: '45s', target: 80 }, // 3. Estresse pesado (pressionando o SQLite)
    { duration: '30s', target: 100 }, // 4. Ponto de ruptura máximo
    { duration: '30s', target: 0 },   // 5. Desaceleração para avaliar recuperação
  ],
  thresholds: {
    // Definimos limites para o Grafana Cloud marcar quando o sistema quebrou:
    'http_req_failed': ['rate<0.15'],    // Falhas acima de 15% marcam alerta
    'http_req_duration': ['p(95)<2000'], // 95% das requisições devem responder em menos de 2s
  },
};

export default function () {
  const url = 'http://localhost:5555/api'; 
  const params = { headers: { 'Content-Type': 'text/plain' } };
  const schemaHash = "a38879a47be02d5f6ce655e112182eab";

  let createdUserId = null;
  let createdTaskId = null;

  // --- 1. OPERAÇÃO: CREATE (Usuário + Tarefas) ---
  const uniqueId = `${__VU}_${__ITER}_${Math.floor(Math.random() * 1000000)}`;
  const uniqueEmail = `stress_${uniqueId}@sec.org`;

  const createPayload = JSON.stringify({
    requestId: __ITER + 1,
    channel: "prisma",
    action: "clientRequest",
    payload: {
      data: {
        schemaHash: schemaHash,
        modelName: "User",
        operation: "create",
        args: {
          data: {
            name: "Carlos Stress",
            email: uniqueEmail,
            password: "SuperSecretPass123!",
            tasks: {
              create: [
                { title: "Tarefa stress 1", completed: false },
                { title: "Tarefa stress 2", completed: true }
              ]
            }
          },
          include: { tasks: true }
        }
      }
    }
  });

  let resCreate = http.post(url, createPayload, params);

  if (check(resCreate, { 'Status Create 200': (r) => r.status === 200 })) {
    try {
      let jsonResponse = JSON.parse(resCreate.body);
      let resultData = jsonResponse.data?.response?.result;
      if (resultData) {
        createdUserId = resultData.id;
        if (resultData.tasks && resultData.tasks.length > 0) {
          createdTaskId = resultData.tasks[0].id;
        }
      }
    } catch (e) {
      // Ignora falhas de parse sob stress extremo
    }
  }

  sleep(0.5); // Pausa menor para aumentar a pressão por segundo

  // --- 2. OPERAÇÃO: READ (Busca tarefas pendentes) ---
  const readPayload = JSON.stringify({
    requestId: __ITER + 2,
    channel: "prisma",
    action: "clientRequest",
    payload: {
      data: {
        schemaHash: schemaHash,
        modelName: "Task",
        operation: "findMany",
        args: {
          where: { completed: false },
          include: { user: true }
        }
      }
    }
  });

  let resRead = http.post(url, readPayload, params);
  check(resRead, { 'Status Read 200': (r) => r.status === 200 });

  sleep(0.5);

  // --- 3. OPERAÇÃO: UPDATE ---
  if (createdTaskId) {
    const updatePayload = JSON.stringify({
      requestId: __ITER + 3,
      channel: "prisma",
      action: "clientRequest",
      payload: {
        data: {
          schemaHash: schemaHash,
          modelName: "Task",
          operation: "update",
          args: {
            where: { id: createdTaskId },
            data: { completed: true }
          }
        }
      }
    });

    let resUpdate = http.post(url, updatePayload, params);
    check(resUpdate, { 'Status Update 200': (r) => r.status === 200 });
  }

  sleep(0.5);

  // --- 4. OPERAÇÃO: DELETE (Cascade) ---
  if (createdUserId) {
    const deletePayload = JSON.stringify({
      requestId: __ITER + 4,
      channel: "prisma",
      action: "clientRequest",
      payload: {
        data: {
          schemaHash: schemaHash,
          modelName: "User",
          operation: "delete",
          args: {
            where: { id: createdUserId }
          }
        }
      }
    });

    let resDelete = http.post(url, deletePayload, params);
    check(resDelete, { 'Status Delete 200': (r) => r.status === 200 });
  }

  sleep(0.5);
}

export function handleSummary(data) {
  return {
    "relatorio_stress.html": htmlReport(data),
    stdout: textSummary(data, { indent: " ", enableColors: true }),
  };
}
