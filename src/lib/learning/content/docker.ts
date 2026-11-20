/**
 * Curated demo lessons for Docker (used by the demo scenario and whenever
 * Gemini is unavailable). Written and checked by the team — this is scripted
 * content and is always labelled as such in the UI (engine: "demo").
 *
 * Kazakh UI falls back to the Russian text of these lessons.
 */
import type { Lesson } from "../types";
import { resourcesFor } from "../../roadmap/resources";

type Lang = "ru" | "en";

function docker1(lang: Lang): Lesson {
  const x = (ru: string, en: string) => (lang === "ru" ? ru : en);
  return {
    id: "docker-1",
    skill: "Docker",
    topic: "containers-images",
    title: x("Docker: контейнеры и образы", "Docker: containers and images"),
    locale: lang,
    level: "none",
    objectives: [
      x("Объяснить разницу между контейнером и виртуальной машиной", "Explain how a container differs from a virtual machine"),
      x("Отличать образ (image) от контейнера (container)", "Tell an image apart from a container"),
      x("Запустить контейнер и опубликовать его порт", "Run a container and publish its port"),
      x("Управлять контейнерами: посмотреть, остановить, удалить", "Manage containers: list, stop and remove them"),
    ],
    explanation: [
      x(
        "Docker упаковывает приложение вместе со всем, что ему нужно для запуска: интерпретатором, библиотеками, настройками. Такой пакет называется образом (image). Образ неизменяем — это шаблон, из которого можно запустить сколько угодно одинаковых копий.",
        "Docker packages an application together with everything it needs to run: the runtime, libraries and configuration. That package is called an image. An image is immutable — a template from which you can start as many identical copies as you like.",
      ),
      x(
        "Контейнер — это запущенный экземпляр образа: изолированный процесс со своей файловой системой, сетью и переменными окружения. Из одного образа nginx можно одновременно запустить три независимых контейнера.",
        "A container is a running instance of an image: an isolated process with its own filesystem, network and environment variables. From one nginx image you can run three independent containers at once.",
      ),
      x(
        "В отличие от виртуальной машины, контейнер не загружает отдельную гостевую операционную систему — он использует ядро ОС хоста. Поэтому контейнеры стартуют за секунды и занимают меньше памяти. Цена этого — изоляция слабее, чем у ВМ.",
        "Unlike a virtual machine, a container does not boot a separate guest operating system — it shares the host's kernel. That is why containers start in seconds and use less memory. The trade-off is weaker isolation than a VM.",
      ),
      x(
        "Сеть контейнера по умолчанию закрыта снаружи. Чтобы открыть сервис, порт публикуют флагом -p ПОРТ_ХОСТА:ПОРТ_КОНТЕЙНЕРА. Например, -p 8080:80 означает: запросы на порт 8080 вашего компьютера уходят на порт 80 внутри контейнера.",
        "A container's network is closed to the outside by default. To expose a service you publish a port with -p HOST_PORT:CONTAINER_PORT. For example, -p 8080:80 sends requests to port 8080 on your machine to port 80 inside the container.",
      ),
      x(
        "Файлы, записанные внутри контейнера, живут в его собственном слое и исчезают при удалении контейнера. Для данных, которые нужно сохранить (например, базы данных), используют тома (volumes) — их разберём в третьем уроке.",
        "Files written inside a container live in its own layer and disappear when the container is removed. For data that must survive (such as a database) you use volumes — covered in the third lesson.",
      ),
    ],
    simpler: x(
      "Представьте форму для печенья и само печенье. Образ — это форма: она не меняется, и по ней можно сделать много одинакового печенья. Контейнер — это конкретное печенье, сделанное по форме: его можно «съесть» (удалить), а форма останется. Команда docker run как раз «печёт» новый контейнер из образа. А -p 8080:80 — это окошко: стучишься в дверь 8080 на своём компьютере и попадаешь в комнату 80 внутри контейнера.",
      "Think of a cookie cutter and the cookies. The image is the cutter: it never changes and you can make many identical cookies with it. A container is one cookie made with that cutter: you can “eat” it (remove it) and the cutter stays. docker run “bakes” a new container from an image. And -p 8080:80 is a window: knock on door 8080 of your computer and you reach room 80 inside the container.",
    ),
    codeExamples: [
      {
        title: x("Первый контейнер", "Your first container"),
        language: "bash",
        code: "docker run hello-world",
        explanation: x(
          "Docker скачает образ hello-world (если его нет локально), создаст из него контейнер, запустит его и выведет приветствие.",
          "Docker pulls the hello-world image (if it is not local yet), creates a container from it, runs it and prints a greeting.",
        ),
      },
      {
        title: x("Веб-сервер с опубликованным портом", "A web server with a published port"),
        language: "bash",
        code: "docker run -d --name web -p 8080:80 nginx\ndocker ps\ndocker logs web",
        explanation: x(
          "-d запускает контейнер в фоне, --name задаёт имя, -p 8080:80 публикует порт. docker ps показывает работающие контейнеры, docker logs — их вывод. Откройте http://localhost:8080.",
          "-d runs the container in the background, --name gives it a name, -p 8080:80 publishes the port. docker ps lists running containers and docker logs shows their output. Open http://localhost:8080.",
        ),
      },
      {
        title: x("Остановить и удалить", "Stop and remove"),
        language: "bash",
        code: "docker stop web\ndocker rm web\ndocker images",
        explanation: x(
          "stop останавливает контейнер, rm удаляет его. Образ nginx при этом остаётся — его видно в docker images.",
          "stop halts the container and rm removes it. The nginx image stays — you can see it in docker images.",
        ),
      },
    ],
    exercise: {
      prompt: x(
        "Запустите веб-сервер nginx в фоне так, чтобы он открывался по адресу http://localhost:8080. Затем выведите список работающих контейнеров, остановите и удалите свой контейнер. Напишите все команды, которые вы использовали, по порядку.",
        "Run an nginx web server in the background so that it opens at http://localhost:8080. Then list running containers, stop your container and remove it. Write down every command you used, in order.",
      ),
      hints: [
        x("Начните с команды, которая создаёт и запускает контейнер из образа.", "Start with the command that creates and starts a container from an image."),
        x("Для фонового режима есть флаг -d, а для публикации порта — флаг -p.", "There is a -d flag for background mode and a -p flag for publishing a port."),
        x("Порт пишется как ПОРТ_ХОСТА:ПОРТ_КОНТЕЙНЕРА, а nginx внутри слушает порт 80. Список — docker ps, остановка — docker stop, удаление — docker rm.", "Ports are written HOST_PORT:CONTAINER_PORT and nginx listens on port 80 inside. List with docker ps, stop with docker stop, remove with docker rm."),
      ],
      solution: "docker run -d --name web -p 8080:80 nginx\ndocker ps\ndocker stop web\ndocker rm web",
      criteria: [
        { label: x("Запуск контейнера командой docker run", "Starts a container with docker run"), keywords: ["docker run"] },
        { label: x("Фоновый режим (-d)", "Background mode (-d)"), keywords: [" -d", "--detach"] },
        { label: x("Публикация порта 8080 → 80", "Publishes port 8080 → 80"), keywords: ["8080:80"] },
        { label: x("Просмотр контейнеров (docker ps)", "Lists containers (docker ps)"), keywords: ["docker ps", "docker container ls"] },
        { label: x("Остановка и удаление (docker stop / docker rm)", "Stops and removes (docker stop / docker rm)"), keywords: ["docker rm", "docker stop"] },
      ],
    },
    takeaways: [
      x("Образ — неизменяемый шаблон, контейнер — запущенный экземпляр образа.", "An image is an immutable template; a container is a running instance of it."),
      x("Контейнеры используют ядро хоста, поэтому они легче и быстрее виртуальных машин.", "Containers share the host kernel, so they are lighter and faster than VMs."),
      x("Порт публикуется флагом -p ПОРТ_ХОСТА:ПОРТ_КОНТЕЙНЕРА.", "Publish a port with -p HOST_PORT:CONTAINER_PORT."),
      x("Данные внутри контейнера пропадают при его удалении — для них нужны тома.", "Data inside a container is lost when it is removed — use volumes for it."),
    ],
    quiz: [
      {
        id: "d1q1",
        type: "mcq",
        topic: "images-vs-containers",
        prompt: x("Чем образ (image) отличается от контейнера (container)?", "How does an image differ from a container?"),
        options: [
          x("Образ — это запущенный процесс, а контейнер — файл на диске", "An image is a running process and a container is a file on disk"),
          x("Образ — неизменяемый шаблон, а контейнер — запущенный экземпляр этого шаблона", "An image is an immutable template and a container is a running instance of it"),
          x("Это одно и то же, просто разные названия", "They are the same thing with different names"),
          x("Образ работает только в Linux, а контейнер — в любой ОС", "Images only work on Linux and containers work on any OS"),
        ],
        correctIndex: 1,
        explanation: x(
          "Образ не меняется и служит шаблоном. Из одного образа можно запустить много контейнеров — каждый со своим состоянием.",
          "An image does not change and acts as a template. You can run many containers from one image, each with its own state.",
        ),
      },
      {
        id: "d1q2",
        type: "mcq",
        topic: "containers-vs-vms",
        prompt: x("Почему контейнеры обычно запускаются быстрее виртуальных машин?", "Why do containers usually start faster than virtual machines?"),
        options: [
          x("Они используют ядро ОС хоста и не загружают отдельную гостевую ОС", "They share the host OS kernel and do not boot a separate guest OS"),
          x("Они всегда работают в облаке", "They always run in the cloud"),
          x("Docker отключает проверки безопасности", "Docker disables security checks"),
          x("Контейнеры не используют оперативную память", "Containers do not use RAM"),
        ],
        correctIndex: 0,
        explanation: x(
          "Виртуальной машине нужно загрузить целую операционную систему. Контейнер — это изолированный процесс на ядре хоста, поэтому ему нечего «загружать».",
          "A VM has to boot a whole operating system. A container is an isolated process on the host kernel, so there is nothing to boot.",
        ),
      },
      {
        id: "d1q3",
        type: "mcq",
        topic: "basic-commands",
        prompt: x("Какая команда показывает работающие контейнеры?", "Which command lists running containers?"),
        options: ["docker images", "docker ps", "docker build", "docker pull"],
        correctIndex: 1,
        explanation: x(
          "docker ps выводит работающие контейнеры (docker ps -a — все, включая остановленные). docker images показывает образы, а не контейнеры.",
          "docker ps lists running containers (docker ps -a shows all, including stopped ones). docker images lists images, not containers.",
        ),
      },
      {
        id: "d1q4",
        type: "scenario",
        topic: "port-mapping",
        scenario: x(
          "Вы запустили команду docker run -d nginx. Контейнер работает (его видно в docker ps), но страница http://localhost:8080 в браузере не открывается.",
          "You ran docker run -d nginx. The container is running (it shows up in docker ps), but http://localhost:8080 does not open in the browser.",
        ),
        prompt: x("Что нужно исправить?", "What needs to be fixed?"),
        options: [
          x("Переустановить Docker", "Reinstall Docker"),
          x("Опубликовать порт: запустить контейнер с флагом -p 8080:80", "Publish the port: run the container with -p 8080:80"),
          x("Добавить флаг --name web", "Add the --name web flag"),
          x("Выполнить docker pull nginx ещё раз", "Run docker pull nginx again"),
        ],
        correctIndex: 1,
        explanation: x(
          "Без -p порт контейнера недоступен с хоста. -p 8080:80 связывает порт 8080 вашего компьютера с портом 80, который слушает nginx.",
          "Without -p the container's port is not reachable from the host. -p 8080:80 maps port 8080 on your machine to port 80 where nginx listens.",
        ),
      },
      {
        id: "d1q5",
        type: "short",
        topic: "container-data",
        prompt: x(
          "Своими словами: что случится с файлами, которые приложение записало внутри контейнера, если контейнер удалить? Как этого избежать?",
          "In your own words: what happens to files an application wrote inside a container when the container is removed? How do you avoid that?",
        ),
        criteria: [
          { label: x("Данные удаляются вместе с контейнером", "The data is removed together with the container"), keywords: ["удал", "пропад", "потер", "исчез", "сотр", "lost", "delete", "remove", "gone", "disappear", "erase"] },
          { label: x("Для сохранения данных используют тома (volumes) или монтирование", "Volumes or mounts keep the data"), keywords: ["volume", "том", "mount", "монтир", "-v "] },
        ],
        minCriteria: 2,
        sampleAnswer: x(
          "Файлы хранятся в слое контейнера и удаляются вместе с ним. Чтобы данные сохранялись, их пишут в том (volume) или в примонтированную папку хоста.",
          "The files live in the container's own layer and are deleted with it. To keep data, write it to a volume or a mounted host folder.",
        ),
        explanation: x(
          "Слой контейнера временный. Тома живут отдельно от контейнера, поэтому база данных или загруженные файлы переживают пересоздание контейнера.",
          "The container layer is temporary. Volumes live separately from the container, so a database or uploads survive re-creating it.",
        ),
      },
    ],
    extraPractice: [
      {
        id: "d1x1",
        type: "mcq",
        topic: "images-vs-containers",
        prompt: x("Из одного образа python:3.12 запустили три контейнера. Сколько образов python:3.12 теперь на диске?", "Three containers were started from one python:3.12 image. How many python:3.12 images are on disk now?"),
        options: [x("Один", "One"), x("Три", "Three"), x("Четыре", "Four"), x("Ни одного", "None")],
        correctIndex: 0,
        explanation: x("Образ один — все три контейнера используют его как общий шаблон.", "There is one image — all three containers use it as a shared template."),
      },
      {
        id: "d1x2",
        type: "mcq",
        topic: "port-mapping",
        prompt: x("Что означает -p 3000:80?", "What does -p 3000:80 mean?"),
        options: [
          x("Порт 3000 на хосте ведёт на порт 80 в контейнере", "Port 3000 on the host goes to port 80 in the container"),
          x("Порт 80 на хосте ведёт на порт 3000 в контейнере", "Port 80 on the host goes to port 3000 in the container"),
          x("Контейнер получит 3000 МБ памяти", "The container gets 3000 MB of memory"),
          x("Запустить 80 копий контейнера", "Start 80 copies of the container"),
        ],
        correctIndex: 0,
        explanation: x("Формат всегда ПОРТ_ХОСТА:ПОРТ_КОНТЕЙНЕРА.", "The format is always HOST_PORT:CONTAINER_PORT."),
      },
      {
        id: "d1x3",
        type: "mcq",
        topic: "basic-commands",
        prompt: x("Как увидеть все контейнеры, включая остановленные?", "How do you see all containers, including stopped ones?"),
        options: ["docker ps -a", "docker images -a", "docker run -a", "docker logs -a"],
        correctIndex: 0,
        explanation: x("Флаг -a (all) у docker ps показывает и остановленные контейнеры.", "The -a (all) flag of docker ps also shows stopped containers."),
      },
    ],
    next: { lessonId: "docker-2", title: x("Dockerfile и сборка образа", "Dockerfile and building an image") },
    resources: resourcesFor("Docker"),
    engine: "demo",
  };
}

function docker2(lang: Lang): Lesson {
  const x = (ru: string, en: string) => (lang === "ru" ? ru : en);
  return {
    id: "docker-2",
    skill: "Docker",
    topic: "dockerfile",
    title: x("Dockerfile и сборка образа", "Dockerfile and building an image"),
    locale: lang,
    level: "basic",
    objectives: [
      x("Написать Dockerfile для Python-приложения", "Write a Dockerfile for a Python application"),
      x("Понимать слои и кэш сборки", "Understand layers and the build cache"),
      x("Различать RUN, CMD и EXPOSE", "Tell RUN, CMD and EXPOSE apart"),
      x("Передавать настройки через переменные окружения", "Pass configuration through environment variables"),
    ],
    explanation: [
      x(
        "Dockerfile — это рецепт образа: по одной инструкции на строку. FROM выбирает базовый образ, WORKDIR задаёт рабочую папку, COPY копирует файлы, RUN выполняет команду во время сборки, CMD — команду при запуске контейнера.",
        "A Dockerfile is the recipe for an image, one instruction per line. FROM picks a base image, WORKDIR sets the working directory, COPY copies files, RUN executes a command at build time and CMD is the command run when a container starts.",
      ),
      x(
        "Каждая инструкция создаёт слой. Docker кэширует слои: если инструкция и её входные файлы не изменились, слой берётся из кэша. Поэтому сначала копируют только requirements.txt и ставят зависимости, а уже потом — весь код. При правке кода зависимости не переустанавливаются.",
        "Each instruction creates a layer. Docker caches layers: if an instruction and its inputs did not change, the layer comes from the cache. That is why you copy requirements.txt and install dependencies first, then copy the rest of the code — editing code does not reinstall dependencies.",
      ),
      x(
        "EXPOSE только документирует, какой порт слушает приложение. Сам по себе он порт не публикует — это по-прежнему делает -p при запуске.",
        "EXPOSE only documents which port the app listens on. It does not publish the port — you still do that with -p at run time.",
      ),
      x(
        "Настройки, которые отличаются между окружениями (адрес базы данных, режим отладки, ключи), не зашивают в образ. Их передают при запуске: -e ИМЯ=значение или --env-file .env. Один и тот же образ тогда работает и на ноутбуке, и на сервере.",
        "Settings that differ between environments (database address, debug mode, keys) are not baked into the image. Pass them at run time with -e NAME=value or --env-file .env, so the same image runs on a laptop and on a server.",
      ),
    ],
    simpler: x(
      "Dockerfile — как список шагов для сборки бутерброда: возьми хлеб (FROM), положи на стол (WORKDIR), достань ингредиенты (COPY), приготовь начинку заранее (RUN). CMD — это то, что происходит, когда бутерброд подают: «съешь меня». Docker запоминает каждый шаг: если начинка не менялась, второй раз её готовить не нужно — поэтому зависимости ставят раньше, чем копируют часто меняющийся код.",
      "A Dockerfile is like a list of steps to make a sandwich: take the bread (FROM), put it on the table (WORKDIR), get the ingredients (COPY), prepare the filling in advance (RUN). CMD is what happens when the sandwich is served. Docker remembers every step: if the filling did not change it does not make it again — so dependencies are installed before copying code that changes often.",
    ),
    codeExamples: [
      {
        title: x("Dockerfile для Python-API", "Dockerfile for a Python API"),
        language: "dockerfile",
        code: 'FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nEXPOSE 8000\nCMD ["python", "app.py"]',
        explanation: x(
          "Зависимости ставятся до копирования кода, чтобы кэш слоя с pip install не сбрасывался при каждой правке.",
          "Dependencies are installed before the code is copied, so the pip install layer stays cached across code edits.",
        ),
      },
      {
        title: x("Сборка и запуск", "Build and run"),
        language: "bash",
        code: "docker build -t my-api:1.0 .\ndocker run -d -p 8000:8000 -e APP_ENV=dev --name api my-api:1.0",
        explanation: x(
          "-t задаёт имя и тег образа, точка — контекст сборки (текущая папка). -e передаёт переменную окружения.",
          "-t sets the image name and tag, the dot is the build context (current folder). -e passes an environment variable.",
        ),
      },
    ],
    exercise: {
      prompt: x(
        "Напишите Dockerfile для приложения на Python, у которого есть файлы requirements.txt и main.py, а сервер слушает порт 5000. Сборка должна использовать кэш зависимостей. Затем напишите команды сборки образа с тегом todo:1.0 и запуска с публикацией порта.",
        "Write a Dockerfile for a Python app that has requirements.txt and main.py and listens on port 5000. The build must reuse the dependency cache. Then write the commands to build the image tagged todo:1.0 and run it with the port published.",
      ),
      hints: [
        x("Начните с FROM python:… и WORKDIR.", "Start with FROM python:… and WORKDIR."),
        x("Сначала скопируйте только requirements.txt и выполните pip install, потом — остальной код.", "Copy only requirements.txt and run pip install first, then copy the rest of the code."),
        x("CMD запускает main.py. Сборка: docker build -t todo:1.0 . — запуск: docker run -p 5000:5000 todo:1.0.", "CMD runs main.py. Build: docker build -t todo:1.0 . — run: docker run -p 5000:5000 todo:1.0."),
      ],
      solution:
        'FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nEXPOSE 5000\nCMD ["python", "main.py"]\n\ndocker build -t todo:1.0 .\ndocker run -d -p 5000:5000 todo:1.0',
      criteria: [
        { label: x("Базовый образ Python (FROM)", "Python base image (FROM)"), keywords: ["from python"] },
        { label: x("Зависимости ставятся до копирования кода", "Dependencies installed before copying code"), keywords: ["copy requirements"] },
        { label: x("Установка зависимостей (pip install)", "Installs dependencies (pip install)"), keywords: ["pip install"] },
        { label: x("Команда запуска (CMD)", "Start command (CMD)"), keywords: ["cmd"] },
        { label: x("Сборка с тегом todo:1.0", "Build tagged todo:1.0"), keywords: ["-t todo:1.0", "--tag todo:1.0"] },
        { label: x("Публикация порта 5000", "Publishes port 5000"), keywords: ["5000:5000"] },
      ],
    },
    takeaways: [
      x("Dockerfile описывает сборку образа пошагово; каждая инструкция — слой.", "A Dockerfile describes the build step by step; each instruction is a layer."),
      x("Сначала зависимости, потом код — так работает кэш.", "Dependencies first, code second — that is what makes caching work."),
      x("RUN выполняется при сборке, CMD — при запуске контейнера.", "RUN executes at build time, CMD when the container starts."),
      x("EXPOSE не публикует порт; настройки передают через -e или --env-file.", "EXPOSE does not publish a port; pass settings with -e or --env-file."),
    ],
    quiz: [
      {
        id: "d2q1",
        type: "mcq",
        topic: "layers-cache",
        prompt: x("Зачем копировать requirements.txt и ставить зависимости до COPY . . ?", "Why copy requirements.txt and install dependencies before COPY . . ?"),
        options: [
          x("Чтобы при изменении кода слой с установкой зависимостей брался из кэша", "So the dependency layer is reused from the cache when only code changes"),
          x("Иначе Docker не найдёт файл requirements.txt", "Otherwise Docker cannot find requirements.txt"),
          x("Так образ будет работать без Python", "So the image runs without Python"),
          x("Это требование синтаксиса Dockerfile", "It is required by Dockerfile syntax"),
        ],
        correctIndex: 0,
        explanation: x("Кэш слоя сбрасывается, когда меняются его входные файлы. Код меняется часто, а requirements.txt — редко.", "A layer's cache is invalidated when its inputs change. Code changes often; requirements.txt rarely does."),
      },
      {
        id: "d2q2",
        type: "mcq",
        topic: "dockerfile-instructions",
        prompt: x("Чем RUN отличается от CMD?", "How does RUN differ from CMD?"),
        options: [
          x("RUN выполняется при сборке образа, CMD — при запуске контейнера", "RUN executes while building the image, CMD when the container starts"),
          x("RUN запускает контейнер, CMD собирает образ", "RUN starts the container, CMD builds the image"),
          x("Разницы нет", "There is no difference"),
          x("CMD работает только в Windows", "CMD only works on Windows"),
        ],
        correctIndex: 0,
        explanation: x("RUN меняет образ (например, ставит пакеты). CMD — команда по умолчанию для каждого нового контейнера.", "RUN changes the image (e.g. installs packages). CMD is the default command for every new container."),
      },
      {
        id: "d2q3",
        type: "mcq",
        topic: "dockerfile-instructions",
        prompt: x("Что делает инструкция EXPOSE 8000?", "What does EXPOSE 8000 do?"),
        options: [
          x("Документирует порт, который слушает приложение, но не публикует его", "Documents the port the app listens on but does not publish it"),
          x("Открывает порт 8000 в интернете", "Opens port 8000 to the internet"),
          x("Запускает сервер на порту 8000", "Starts a server on port 8000"),
          x("Запрещает использовать другие порты", "Forbids using other ports"),
        ],
        correctIndex: 0,
        explanation: x("Публикует порт только -p при docker run (или ports в Compose).", "Only -p in docker run (or ports in Compose) publishes a port."),
      },
      {
        id: "d2q4",
        type: "scenario",
        topic: "env-config",
        scenario: x(
          "Ваше приложение читает адрес базы данных из переменной DATABASE_URL. На ноутбуке и на сервере адреса разные, а образ вы хотите собрать один раз.",
          "Your app reads the database address from DATABASE_URL. It differs between your laptop and the server, and you want to build the image only once.",
        ),
        prompt: x("Как правильно передать адрес?", "What is the right way to pass the address?"),
        options: [
          x("Прописать адрес в Dockerfile через ENV и пересобирать образ для каждого окружения", "Hard-code it in the Dockerfile with ENV and rebuild per environment"),
          x("Передать при запуске: docker run -e DATABASE_URL=… или --env-file", "Pass it at run time: docker run -e DATABASE_URL=… or --env-file"),
          x("Записать адрес в код приложения", "Write the address into the application code"),
          x("Передать его через EXPOSE", "Pass it through EXPOSE"),
        ],
        correctIndex: 1,
        explanation: x("Конфигурация окружения передаётся при запуске — образ остаётся одинаковым везде.", "Environment configuration is supplied at run time, so the image stays the same everywhere."),
      },
      {
        id: "d2q5",
        type: "short",
        topic: "build-command",
        prompt: x("Объясните, что делает команда docker build -t my-api:1.0 .", "Explain what docker build -t my-api:1.0 . does."),
        criteria: [
          { label: x("Собирает образ по Dockerfile", "Builds an image from the Dockerfile"), keywords: ["собира", "сборк", "build", "dockerfile", "образ", "image"] },
          { label: x("-t задаёт имя и тег (версию) образа", "-t sets the image name and tag"), keywords: ["тег", "tag", "имя", "name", "назван", "верси", "version"] },
          { label: x("Точка — контекст сборки (текущая папка)", "The dot is the build context (current folder)"), keywords: ["контекст", "context", "текущ", "current", "папк", "директор", "director", "folder"] },
        ],
        minCriteria: 3,
        sampleAnswer: x(
          "Команда собирает образ по Dockerfile, называет его my-api с тегом 1.0, а точка означает, что контекстом сборки служит текущая папка.",
          "It builds an image from the Dockerfile, names it my-api with tag 1.0, and the dot means the current folder is the build context.",
        ),
        explanation: x("Контекст — это файлы, которые Docker может копировать инструкцией COPY.", "The context is the set of files COPY can access."),
      },
    ],
    extraPractice: [
      {
        id: "d2x1",
        type: "mcq",
        topic: "layers-cache",
        prompt: x("Вы изменили одну строку в main.py и пересобрали образ. Какие слои пересоберутся при правильном Dockerfile?", "You changed one line in main.py and rebuilt. With a well-ordered Dockerfile, which layers are rebuilt?"),
        options: [
          x("Только слои начиная с COPY . . и далее", "Only the layers from COPY . . onwards"),
          x("Все слои, включая FROM", "All layers including FROM"),
          x("Только слой pip install", "Only the pip install layer"),
          x("Никакие", "None"),
        ],
        correctIndex: 0,
        explanation: x("Слои до изменившегося входа берутся из кэша.", "Layers before the changed input come from the cache."),
      },
      {
        id: "d2x2",
        type: "mcq",
        topic: "dockerfile-instructions",
        prompt: x("Какая инструкция выбирает базовый образ?", "Which instruction picks the base image?"),
        options: ["FROM", "WORKDIR", "COPY", "CMD"],
        correctIndex: 0,
        explanation: x("FROM всегда идёт первой и задаёт основу образа.", "FROM comes first and sets the base of the image."),
      },
      {
        id: "d2x3",
        type: "mcq",
        topic: "env-config",
        prompt: x("Как передать в контейнер сразу много переменных окружения из файла?", "How do you pass many environment variables from a file?"),
        options: ["--env-file .env", "-p .env", "EXPOSE .env", "docker pull .env"],
        correctIndex: 0,
        explanation: x("--env-file читает переменные построчно из файла.", "--env-file reads variables line by line from a file."),
      },
    ],
    next: { lessonId: "docker-3", title: x("Тома, сети и Docker Compose", "Volumes, networks and Docker Compose") },
    resources: resourcesFor("Docker"),
    engine: "demo",
  };
}

function docker3(lang: Lang): Lesson {
  const x = (ru: string, en: string) => (lang === "ru" ? ru : en);
  return {
    id: "docker-3",
    skill: "Docker",
    topic: "compose",
    title: x("Тома, сети и Docker Compose", "Volumes, networks and Docker Compose"),
    locale: lang,
    level: "some",
    objectives: [
      x("Сохранять данные с помощью именованных томов", "Persist data with named volumes"),
      x("Понимать, как сервисы находят друг друга в сети Compose", "Understand how services find each other in a Compose network"),
      x("Описать API и базу данных в compose.yaml", "Describe an API and a database in compose.yaml"),
      x("Знать ограничения depends_on", "Know the limits of depends_on"),
    ],
    explanation: [
      x(
        "Именованный том (named volume) хранит данные вне контейнера. Для PostgreSQL его монтируют в /var/lib/postgresql/data: контейнер можно пересоздать или обновить, а данные останутся.",
        "A named volume stores data outside the container. For PostgreSQL it is mounted at /var/lib/postgresql/data: you can re-create or upgrade the container and the data stays.",
      ),
      x(
        "Docker Compose описывает несколько сервисов в одном файле compose.yaml и запускает их одной командой docker compose up. Все сервисы попадают в общую сеть, где каждый доступен по имени сервиса: API обращается к базе по хосту db, а не localhost.",
        "Docker Compose describes several services in one compose.yaml and starts them with docker compose up. All services join a shared network where each one is reachable by its service name: the API talks to the database at host db, not localhost.",
      ),
      x(
        "localhost внутри контейнера означает сам этот контейнер. Поэтому строка подключения с localhost из контейнера API не найдёт базу данных в соседнем контейнере.",
        "localhost inside a container means that container itself. A connection string with localhost in the API container will not reach a database in another container.",
      ),
      x(
        "depends_on задаёт порядок запуска, но по умолчанию не ждёт, пока база будет готова принимать подключения. Для этого добавляют healthcheck и условие condition: service_healthy, а в приложении — повторные попытки подключения.",
        "depends_on controls start order but by default does not wait until the database accepts connections. For that, add a healthcheck with condition: service_healthy, and retry connections in the app.",
      ),
      x(
        "docker compose down останавливает и удаляет контейнеры и сеть, но тома сохраняет. docker compose down -v удаляет и тома — вместе с данными базы.",
        "docker compose down stops and removes containers and the network but keeps volumes. docker compose down -v also removes volumes — with the database data.",
      ),
    ],
    simpler: x(
      "Compose — это общежитие для контейнеров: все живут в одном здании (сети) и зовут друг друга по именам комнат (имена сервисов). Если API крикнет «localhost», он позовёт сам себя. Том — это личный шкафчик в подвале: даже если жильца переселить (пересоздать контейнер), вещи в шкафчике останутся. А depends_on — это просто очередь при заселении, а не гарантия, что сосед уже проснулся.",
      "Compose is a dormitory for containers: they all live in one building (the network) and call each other by room name (service name). If the API shouts “localhost” it calls itself. A volume is a locker in the basement: even if a resident moves out (the container is re-created), the things in the locker stay. depends_on is just the check-in queue, not a guarantee that the neighbour is awake.",
    ),
    codeExamples: [
      {
        title: x("API и PostgreSQL в compose.yaml", "API and PostgreSQL in compose.yaml"),
        language: "yaml",
        code:
          'services:\n  api:\n    build: .\n    ports:\n      - "8000:8000"\n    environment:\n      DATABASE_URL: postgresql://app:secret@db:5432/app\n    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_USER: app\n      POSTGRES_PASSWORD: secret\n      POSTGRES_DB: app\n    volumes:\n      - pgdata:/var/lib/postgresql/data\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U app"]\n      interval: 5s\n      retries: 5\nvolumes:\n  pgdata:',
        explanation: x(
          "API обращается к базе по имени сервиса db. Том pgdata хранит данные, healthcheck позволяет API дождаться готовой базы. Пароль здесь учебный — в реальном проекте секреты не хранят в репозитории.",
          "The API reaches the database by service name db. The pgdata volume keeps the data and the healthcheck lets the API wait for a ready database. The password is for practice only — real projects keep secrets out of the repository.",
        ),
      },
      {
        title: x("Управление стеком", "Managing the stack"),
        language: "bash",
        code: "docker compose up -d --build\ndocker compose ps\ndocker compose logs -f api\ndocker compose down",
        explanation: x("up -d --build собирает и запускает всё в фоне, down останавливает стек (тома остаются).", "up -d --build builds and starts everything in the background; down stops the stack (volumes stay)."),
      },
    ],
    exercise: {
      prompt: x(
        "Опишите в compose.yaml два сервиса: web (собирается из текущей папки, порт 3000 публикуется наружу) и redis (образ redis:7). Приложение web подключается к Redis через переменную REDIS_URL. Напишите файл и команду запуска.",
        "Describe two services in compose.yaml: web (built from the current folder, port 3000 published) and redis (image redis:7). The web app connects to Redis via the REDIS_URL variable. Write the file and the start command.",
      ),
      hints: [
        x("Верхний уровень файла — ключ services:, внутри — web и redis.", "The top-level key is services:, with web and redis inside."),
        x("Для web используйте build: . и ports: \"3000:3000\". Для redis — image: redis:7.", "Use build: . and ports: \"3000:3000\" for web, and image: redis:7 for redis."),
        x("В REDIS_URL хостом должно быть имя сервиса: redis://redis:6379. Запуск — docker compose up -d.", "REDIS_URL must use the service name as host: redis://redis:6379. Start with docker compose up -d."),
      ],
      solution:
        'services:\n  web:\n    build: .\n    ports:\n      - "3000:3000"\n    environment:\n      REDIS_URL: redis://redis:6379\n    depends_on:\n      - redis\n  redis:\n    image: redis:7\n\ndocker compose up -d',
      criteria: [
        { label: x("Блок services с web и redis", "services block with web and redis"), keywords: ["services:"] },
        { label: x("web собирается из текущей папки (build: .)", "web is built from the current folder (build: .)"), keywords: ["build: ."] },
        { label: x("Публикация порта 3000", "Publishes port 3000"), keywords: ["3000:3000"] },
        { label: x("Redis из образа redis:7", "Redis from the redis:7 image"), keywords: ["redis:7"] },
        { label: x("Подключение по имени сервиса (redis://redis…)", "Connects by service name (redis://redis…)"), keywords: ["redis://redis"] },
        { label: x("Запуск docker compose up", "Starts with docker compose up"), keywords: ["compose up"] },
      ],
    },
    takeaways: [
      x("Именованные тома сохраняют данные при пересоздании контейнеров.", "Named volumes keep data when containers are re-created."),
      x("В Compose сервисы доступны друг другу по имени сервиса.", "In Compose, services reach each other by service name."),
      x("localhost внутри контейнера — это сам контейнер.", "localhost inside a container is the container itself."),
      x("depends_on не ждёт готовности — нужен healthcheck.", "depends_on does not wait for readiness — use a healthcheck."),
    ],
    quiz: [
      {
        id: "d3q1",
        type: "mcq",
        topic: "volumes",
        prompt: x("Зачем контейнеру PostgreSQL именованный том?", "Why does a PostgreSQL container need a named volume?"),
        options: [
          x("Чтобы данные базы сохранялись при пересоздании контейнера", "So database data survives re-creating the container"),
          x("Чтобы база работала быстрее процессора", "So the database is faster than the CPU"),
          x("Без тома PostgreSQL не запускается", "PostgreSQL cannot start without one"),
          x("Чтобы открыть порт 5432", "To open port 5432"),
        ],
        correctIndex: 0,
        explanation: x("Без тома данные лежат в слое контейнера и пропадут вместе с ним.", "Without a volume the data sits in the container layer and is lost with it."),
      },
      {
        id: "d3q2",
        type: "mcq",
        topic: "compose-network",
        prompt: x("В compose.yaml есть сервисы api и db. Как api должен обращаться к базе?", "compose.yaml has services api and db. How should api reach the database?"),
        options: [x("По хосту db", "Via host db"), x("По хосту localhost", "Via host localhost"), x("По IP-адресу ноутбука", "Via the laptop's IP address"), x("Никак, сервисы изолированы", "It cannot; services are isolated")],
        correctIndex: 0,
        explanation: x("Compose создаёт общую сеть с DNS по именам сервисов.", "Compose creates a shared network with DNS by service name."),
      },
      {
        id: "d3q3",
        type: "mcq",
        topic: "compose-commands",
        prompt: x("Чем docker compose down отличается от docker compose down -v?", "How does docker compose down differ from docker compose down -v?"),
        options: [
          x("С -v удаляются ещё и тома вместе с данными", "With -v the volumes and their data are removed too"),
          x("С -v выводится подробный лог", "-v prints a verbose log"),
          x("Без -v контейнеры не останавливаются", "Without -v the containers are not stopped"),
          x("Ничем", "No difference"),
        ],
        correctIndex: 0,
        explanation: x("-v (volumes) — осторожно: так удаляются данные базы.", "-v (volumes) — careful: it deletes the database data."),
      },
      {
        id: "d3q4",
        type: "scenario",
        topic: "depends-on",
        scenario: x(
          "После docker compose up сервис api падает с ошибкой «connection refused» к базе, хотя в compose.yaml указано depends_on: [db]. Через минуту ручной перезапуск api помогает.",
          "After docker compose up the api service crashes with “connection refused” to the database, even though compose.yaml has depends_on: [db]. A manual restart a minute later works.",
        ),
        prompt: x("В чём причина и как исправить?", "What is the cause and how do you fix it?"),
        options: [
          x("depends_on только задаёт порядок запуска; нужен healthcheck с condition: service_healthy и повторные попытки подключения", "depends_on only orders startup; add a healthcheck with condition: service_healthy and connection retries"),
          x("Нужно поменять порт базы на 8080", "Change the database port to 8080"),
          x("Нужно удалить том pgdata", "Delete the pgdata volume"),
          x("Compose не поддерживает базы данных", "Compose does not support databases"),
        ],
        correctIndex: 0,
        explanation: x("Контейнер базы запущен, но PostgreSQL ещё инициализируется. healthcheck позволяет дождаться готовности.", "The database container is running but PostgreSQL is still initialising. A healthcheck waits for readiness."),
      },
      {
        id: "d3q5",
        type: "short",
        topic: "compose-network",
        prompt: x("Почему в DATABASE_URL сервиса api указан хост db, а не localhost?", "Why does the api service's DATABASE_URL use host db instead of localhost?"),
        criteria: [
          { label: x("localhost внутри контейнера — это сам контейнер", "localhost inside a container is the container itself"), keywords: ["сам контейнер", "самого контейнера", "сам себя", "себя", "itself", "same container", "its own", "свой контейнер", "внутри контейнера"] },
          { label: x("Сервисы Compose находят друг друга по имени сервиса в общей сети", "Compose services find each other by service name on a shared network"), keywords: ["имя сервиса", "имени сервиса", "service name", "сеть", "сети", "network", "dns"] },
        ],
        minCriteria: 2,
        sampleAnswer: x(
          "localhost в контейнере api указывает на сам контейнер api. Compose объединяет сервисы в сеть, где база доступна по имени сервиса db.",
          "localhost in the api container points to the api container itself. Compose puts services on a network where the database is reachable by its service name, db.",
        ),
        explanation: x("Это самая частая ошибка при переходе с локальной разработки на Compose.", "This is the most common mistake when moving from local development to Compose."),
      },
    ],
    extraPractice: [
      {
        id: "d3x1",
        type: "mcq",
        topic: "compose-network",
        prompt: x("Сервис web обращается к сервису cache. Какой хост указать в строке подключения?", "Service web connects to service cache. Which host goes in the connection string?"),
        options: ["cache", "localhost", "127.0.0.1", "web"],
        correctIndex: 0,
        explanation: x("Хост — имя целевого сервиса.", "The host is the target service's name."),
      },
      {
        id: "d3x2",
        type: "mcq",
        topic: "volumes",
        prompt: x("Что произойдёт с томом pgdata после docker compose down (без -v)?", "What happens to the pgdata volume after docker compose down (without -v)?"),
        options: [x("Он сохранится", "It is kept"), x("Он удалится", "It is deleted"), x("Он очистится, но останется", "It is emptied but kept"), x("Он переместится в образ", "It moves into the image")],
        correctIndex: 0,
        explanation: x("down без -v тома не трогает.", "down without -v leaves volumes alone."),
      },
      {
        id: "d3x3",
        type: "mcq",
        topic: "depends-on",
        prompt: x("Что гарантирует обычный depends_on?", "What does plain depends_on guarantee?"),
        options: [
          x("Только порядок запуска контейнеров", "Only the container start order"),
          x("Что база данных готова принимать подключения", "That the database accepts connections"),
          x("Что сервисы в разных сетях", "That services are on different networks"),
          x("Что порт опубликован", "That the port is published"),
        ],
        correctIndex: 0,
        explanation: x("Готовность проверяют через healthcheck.", "Readiness is checked with a healthcheck."),
      },
    ],
    next: null,
    resources: resourcesFor("Docker"),
    engine: "demo",
  };
}

export const DOCKER_LESSON_IDS = ["docker-1", "docker-2", "docker-3"] as const;

const BUILDERS: Record<string, (l: Lang) => Lesson> = { "docker-1": docker1, "docker-2": docker2, "docker-3": docker3 };

export function curatedDockerLesson(id: string, lang: Lang): Lesson | null {
  const b = BUILDERS[id];
  return b ? b(lang) : null;
}

/** Titles used by the path generator (Russian / English). */
export const DOCKER_OUTLINE: { id: string; topic: string; title: Record<Lang, string> }[] = [
  { id: "docker-1", topic: "containers-images", title: { ru: "Docker: контейнеры и образы", en: "Docker: containers and images" } },
  { id: "docker-2", topic: "dockerfile", title: { ru: "Dockerfile и сборка образа", en: "Dockerfile and building an image" } },
  { id: "docker-3", topic: "compose", title: { ru: "Тома, сети и Docker Compose", en: "Volumes, networks and Docker Compose" } },
];
