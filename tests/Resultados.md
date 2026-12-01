PS C:\Users\Joao Francisco\lab-orm-backend> k6 cloud run tests/teste_stress.js --local-execution
WARN[0000] No projectID specified, using default project of the https://browngrotto499.grafana.net stack 

         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 


     execution: local
        script: tests/teste_stress.js
        output: cloud (https://browngrotto499.grafana.net/a/k6-app/runs/9052718)

     scenarios: (100.00%) 1 scenario, 100 max VUs, 3m15s max duration (incl. graceful stop):
              * default: Up to 100 looping VUs for 2m45s over 5 stages (gracefulRampDown: 30s, gracefulStop: 30s)



  █ THRESHOLDS 

    http_req_duration
    ✓ 'p(95)<2000' p(95)=6.41ms

    http_req_failed
    ✓ 'rate<0.15' rate=0.00%


  █ TOTAL RESULTS 

    checks_total.......: 8494    50.975887/s
    checks_succeeded...: 100.00% 8494 out of 8494
    checks_failed......: 0.00%   0 out of 8494

    ✓ Status Create 200
    ✓ Status Read 200

    HTTP
    http_req_duration..............: avg=3.04ms min=0s med=2.6ms max=40.82ms p(90)=4.87ms p(95)=6.41ms
      { expected_response:true }...: avg=3.04ms min=0s med=2.6ms max=40.82ms p(90)=4.87ms p(95)=6.41ms
    http_req_failed................: 0.00%  0 out of 8494
    http_reqs......................: 8494   50.975887/s

    EXECUTION
    iteration_duration.............: avg=2.01s  min=2s med=2s    max=2.08s   p(90)=2.01s  p(95)=2.02s 
    iterations.....................: 4247   25.487943/s
    vus............................: 2      min=1         max=100
    vus_max........................: 100    min=100       max=100

    NETWORK
    data_received..................: 3.7 MB 22 kB/s
    data_sent......................: 3.8 MB 23 kB/s




running (2m46.6s), 000/100 VUs, 4247 complete and 0 interrupted iterations
default ✓ [======================================] 000/100 VUs  2m45s
PS C:\Users\Joao Francisco\lab-orm-backend> k6 cloud run tests/teste_carga.js --local-execution   
WARN[0000] No projectID specified, using default project of the https://browngrotto499.grafana.net stack 

         /\      Grafana   /‾‾/  
    /\  /  \     |\  __   /  /   
   /  \/    \    | |/ /  /   ‾‾\ 
  /          \   |   (  |  (‾)  |
 / __________ \  |_|\_\  \_____/ 


     execution: local
        script: tests/teste_carga.js
        output: cloud (https://browngrotto499.grafana.net/a/k6-app/runs/9052785)

     scenarios: (100.00%) 1 scenario, 30 max VUs, 2m30s max duration (incl. graceful stop):
              * default: Up to 30 looping VUs for 2m0s over 3 stages (gracefulRampDown: 30s, gracefulStop: 30s)



  █ TOTAL RESULTS 

    checks_total.......: 930     7.736005/s
    checks_succeeded...: 100.00% 930 out of 930
    checks_failed......: 0.00%   0 out of 930

    ✓ User e Tasks criados
    ✓ Tasks lidas

    HTTP
    http_req_duration..............: avg=1.87ms min=0s med=1.71ms max=7.79ms p(90)=3.05ms p(95)=3.36ms
      { expected_response:true }...: avg=1.87ms min=0s med=1.71ms max=7.79ms p(90)=3.05ms p(95)=3.36ms
    http_req_failed................: 0.00%  0 out of 930
    http_reqs......................: 930    7.736005/s

    EXECUTION
    iteration_duration.............: avg=4s     min=4s med=4s     max=4.01s  p(90)=4s     p(95)=4.01s 
    iterations.....................: 465    3.868002/s
    vus............................: 1      min=1        max=30
    vus_max........................: 30     min=30       max=30

    NETWORK
    data_received..................: 399 kB 3.3 kB/s
    data_sent......................: 427 kB 3.6 kB/s




running (2m00.2s), 00/30 VUs, 465 complete and 0 interrupted iterations
default ✓ [======================================] 00/30 VUs  2m0s