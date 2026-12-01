import http from 'k6/http';
import { sleep, check } from 'k6';
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 30 },
    { duration: '30s', target: 0 },
  ],
};

export default function () {
  const url = 'http://localhost:5555/api'; 
  const params = { headers: { 'Content-Type': 'text/plain' } };
  const schemaHash = "a38879a47be02d5f6ce655e112182eab";

  let createdUserId = null;
  let createdTaskId = null;

  // --- 1. OPERAÇÃO: CREATE ---
  const uniqueId = `${__VU}_${__ITER}_${Math.floor(Math.random() * 100000)}`;
  const uniqueEmail = `carlos_${uniqueId}@sec.org`;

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
            name: "Carlos Silveira",
            email: uniqueEmail,
            password: "SuperSecretPass123!",
            tasks: {
              create: [
                { title: "Construir algoritmo inicial", completed: false },
                { title: "Revisar anotações de Babbage", completed: true }
              ]
            }
          },
          include: { tasks: true }
        }
      }
    }
  });

  let resCreate = http.post(url, createPayload, params);

  if (check(resCreate, { 'User e Tasks criados': (r) => r.status === 200 })) {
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
      console.error("Erro ao processar JSON do Create:", e.message);
    }
  }

  sleep(1);

  // --- 2. OPERAÇÃO: READ ---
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
  check(resRead, { 'Tasks lidas': (r) => r.status === 200 });

  sleep(1);

  // --- 3. OPERAÇÃO: UPDATE ---
  // ALTERAÇÃO: Só executa se o createdTaskId foi capturado com sucesso no passo 1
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
    check(resUpdate, { 'Task atualizada': (r) => r.status === 200 });
  }

  sleep(1);

  // --- 4. OPERAÇÃO: DELETE ---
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
    check(resDelete, { 'User deletado (Cascade)': (r) => r.status === 200 });
  }

  sleep(1);
}

export function handleSummary(data) {
  return {
    "relatorio_carga.html": htmlReport(data),
    stdout: textSummary(data, { indent: " ", enableColors: true }),
  };
}
