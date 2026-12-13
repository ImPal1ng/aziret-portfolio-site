# Prometheus + Grafana

Локальный стенд для Linux-хоста или Linux-ВМ с Docker Engine и Docker Compose v2. Предварительно убедитесь, что порты 3000 и 9090 свободны. Монтирование корневой файловой системы в Node Exporter даёт контейнеру чтение метрик Linux-хоста. Используйте отдельную лабораторную ВМ. Метрики Docker VM на Windows относятся к Linux-среде, а не к Windows.

```sh
docker compose config --quiet
docker compose up -d
docker compose exec prometheus promtool check config /etc/prometheus/prometheus.yml
python tests/check_outage.py
```

Grafana: http://127.0.0.1:3000/d/portfolio-infra. Выполните первоначальный вход по процедуре Grafana и смените пароль. Prometheus: http://127.0.0.1:9090/targets. Сценарий отключает только тестовый контейнер demo, проверяет 1 → 0, состояние firing и возврат к 1. Настроено правило Prometheus, без внешней отправки уведомлений.

Для остановки: `docker compose down`. Данные в именованных томах сохраняются. Панели CPU, RAM, диска и HTTP-доступности добавляются при старте. Для Linux со специфическим типом корневой файловой системы может понадобиться адаптировать фильтр панели диска.

Статус текущего прогона: контейнеры не запускались, поскольку Docker/Compose недоступны. Сценарий и снимки реального дашборда остаются проверкой на доступном Linux-стенде.
