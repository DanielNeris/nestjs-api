# 🏗️ Arquitetura do NestJS - Explicação Completa

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Arquitetura Modular](#arquitetura-modular)
3. [Dependency Injection (DI)](#dependency-injection-di)
4. [ConfigService - Por que usar `.get()`?](#configservice---por-que-usar-get)
5. [Fluxo de uma Requisição](#fluxo-de-uma-requisição)
6. [Estrutura do Projeto](#estrutura-do-projeto)

---

## 🎯 Visão Geral

O NestJS é um framework **modular** e **orientado a classes** que usa **Dependency Injection** para gerenciar dependências.

### Conceitos Principais:

- **Modules**: Organizam o código em blocos funcionais
- **Controllers**: Lidam com requisições HTTP
- **Services**: Contêm a lógica de negócio
- **Providers**: Classes que podem ser injetadas (Services, Repositories, etc)
- **Dependency Injection**: Sistema que gerencia e injeta dependências automaticamente

---

## 🧩 Arquitetura Modular

### Hierarquia de Módulos

```
AppModule (Root)
  ├── ConfigModule (Global)
  ├── AuthModule
  │   ├── AuthController
  │   ├── AuthService
  │   └── JwtModule (Global)
  └── PrismaService (Global)
```

### Como Funciona:

1. **AppModule** é o módulo raiz que importa todos os outros
2. **Módulos filhos** (como `AuthModule`) são importados no `AppModule`
3. **Módulos globais** (`isGlobal: true`) ficam disponíveis em todos os módulos sem precisar importar

### Exemplo do seu código:

```typescript
// app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // ✅ Global - disponível em todos os módulos
    AuthModule, // ✅ Importado - precisa estar aqui para ser usado
  ],
  providers: [PrismaService], // ✅ Provider global
})
```

---

## 💉 Dependency Injection (DI)

### O que é?

**Dependency Injection** é um padrão onde as dependências são **fornecidas** (injetadas) para uma classe, em vez de a classe criar suas próprias dependências.

### Por que usar?

✅ **Testabilidade**: Fácil de mockar dependências em testes  
✅ **Reutilização**: Mesma instância compartilhada  
✅ **Manutenibilidade**: Código mais limpo e organizado  
✅ **Flexibilidade**: Fácil trocar implementações

### Como Funciona no NestJS:

```typescript
// 1. Você declara uma dependência no construtor
@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService, // ← NestJS injeta automaticamente
    private jwtService: JwtService, // ← NestJS injeta automaticamente
  ) {}
}

// 2. NestJS verifica:
//    - PrismaService está registrado como provider?
//    - JwtService está registrado como provider?
//    - Se sim, cria uma instância e injeta
```

### Ciclo de Vida:

```
1. NestJS lê os decorators (@Module, @Injectable)
2. Cria um "Container de Dependências" (DI Container)
3. Registra todos os providers
4. Quando uma classe precisa de uma dependência:
   a. Verifica se já existe uma instância
   b. Se não existe, cria uma nova
   c. Injeta no construtor
5. Compartilha a mesma instância (Singleton por padrão)
```

---

## 🔧 ConfigService - Por que usar `.get()`?

### O Problema com `process.env` direto:

```typescript
// ❌ PROBLEMA: process.env pode ser undefined
const secret = process.env.JWT_SECRET; // pode ser undefined
const port = process.env.PORT; // pode ser undefined

// ❌ PROBLEMA: Sem validação
const dbUrl = process.env.DATABASE_URL; // pode estar mal formatado
```

### Por que usar ConfigService?

```typescript
// ✅ SOLUÇÃO: ConfigService com validação e tipagem
constructor(private configService: ConfigService) {
  const secret = configService.get<string>('JWT_SECRET'); // ✅ Tipado
  const port = configService.get<number>('PORT', 3000); // ✅ Com fallback
}
```

### Vantagens do `.get()`:

1. **Validação**: ConfigModule pode validar variáveis de ambiente
2. **Tipagem**: TypeScript sabe o tipo retornado
3. **Fallback**: Pode fornecer valores padrão
4. **Transformação**: Pode converter strings para números, etc
5. **Cache**: Pode cachear valores para performance
6. **Centralização**: Um único lugar para gerenciar configurações

### Como Funciona:

```typescript
// 1. ConfigModule.forRoot() carrega o .env
ConfigModule.forRoot({
  isGlobal: true, // ✅ Disponível em todos os módulos
});

// 2. ConfigService lê as variáveis
configService.get<string>('JWT_SECRET');
//    ↓
// Lê de: process.env.JWT_SECRET
//    ↓
// Retorna: string | undefined (ou o valor padrão se fornecido)

// 3. Com validação (opcional):
configService.get<string>('JWT_SECRET', {
  infer: true, // Infere o tipo
  required: true, // Lança erro se não existir
});
```

### Exemplo Prático:

```typescript
// ❌ ANTES (sem ConfigService)
export class PrismaService {
  constructor() {
    const url = process.env.DATABASE_URL; // Pode ser undefined!
    // Se undefined, vai quebrar em runtime
  }
}

// ✅ DEPOIS (com ConfigService)
export class PrismaService {
  constructor(private configService: ConfigService) {
    // ✅ Tipado, validado, com fallback possível
    const url = configService.get<string>('DATABASE_URL', 'postgresql://...');
  }
}
```

---

## 🔄 Fluxo de uma Requisição

### Exemplo: POST /auth/signin

```
1. Cliente faz requisição
   POST http://localhost:3000/auth/signin
   Body: { "email": "...", "password": "..." }

2. NestJS recebe a requisição
   ↓
   Express (HTTP Server) recebe

3. Router resolve a rota
   ↓
   Encontra: AuthController.signin()

4. Pipes executam (validação)
   ↓
   ZodValidationPipe valida o body contra SignInDTO
   ✅ Se válido: continua
   ❌ Se inválido: retorna 400 BadRequest

5. Controller recebe dados validados
   ↓
   AuthController.signin(body: SignInDTO)

6. Controller chama Service
   ↓
   this.authService.signin(body)

7. Service executa lógica de negócio
   ↓
   - Busca usuário no banco (PrismaService)
   - Compara senha (bcrypt)
   - Gera JWT (JwtService)
   - Retorna resultado

8. Response é enviada
   ↓
   {
     "success": true,
     "data": {
       "user": {...},
       "accessToken": "..."
     }
   }
```

### Diagrama Visual:

```
HTTP Request
    ↓
[Express] → Recebe requisição
    ↓
[Router] → Encontra rota /auth/signin
    ↓
[ZodValidationPipe] → Valida body
    ↓
[AuthController.signin] → Recebe DTO validado
    ↓
[AuthService.signin] → Lógica de negócio
    ├── [PrismaService] → Busca no banco
    ├── [bcrypt] → Compara senha
    └── [JwtService] → Gera token
    ↓
Response JSON
```

---

## 📁 Estrutura do Projeto

### Seu Projeto Atual:

```
src/
├── main.ts                    # 🚀 Entry point - inicia a aplicação
├── app.module.ts             # 📦 Módulo raiz
│
├── auth/                      # 🔐 Módulo de autenticação
│   ├── auth.module.ts        # Módulo do Auth
│   ├── auth.controller.ts    # Rotas HTTP (/auth/signup, /auth/signin)
│   ├── auth.service.ts       # Lógica de negócio (validação, JWT)
│   ├── auth.guard.ts         # Proteção de rotas (JWT)
│   ├── dtos/
│   │   └── auth.ts           # Schemas Zod + DTOs
│   └── constants/
│       └── jwt.constants.ts  # Constantes JWT
│
└── prisma/
    └── prisma.service.ts     # 🗄️ Serviço do banco de dados
```

### Responsabilidades:

| Arquivo              | Responsabilidade                                |
| -------------------- | ----------------------------------------------- |
| `main.ts`            | Inicia o servidor HTTP                          |
| `app.module.ts`      | Configura módulos globais (ConfigModule, Pipes) |
| `auth.module.ts`     | Configura módulo de auth (JWT, providers)       |
| `auth.controller.ts` | Define rotas HTTP e recebe requisições          |
| `auth.service.ts`    | Contém lógica de negócio (validação, hash, JWT) |
| `auth.guard.ts`      | Protege rotas que precisam autenticação         |
| `prisma.service.ts`  | Abstração do banco de dados                     |

---

## 🎓 Conceitos Avançados

### 1. Lifecycle Hooks

```typescript
@Injectable()
export class PrismaService implements OnModuleInit {
  async onModuleInit() {
    // ✅ Executa quando o módulo é inicializado
    await this.$connect();
  }
}
```

### 2. Global Providers

```typescript
// app.module.ts
providers: [
  {
    provide: APP_PIPE, // ✅ Aplica globalmente
    useClass: ZodValidationPipe,
  },
];
```

### 3. Module Scoping

```typescript
// Módulo Global
ConfigModule.forRoot({ isGlobal: true });
// ✅ Disponível em TODOS os módulos

// Módulo Normal
AuthModule;
// ✅ Disponível apenas onde é importado
```

---

## 🚀 Como Rodar sua API

### 1. Com Docker (Recomendado):

```bash
docker-compose up
```

### 2. Localmente:

```bash
pnpm install
pnpm run start:dev
```

### 3. Testar:

```bash
# Sign Up
POST http://localhost:3000/auth/signup
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}

# Sign In
POST http://localhost:3000/auth/signin
{
  "email": "john@example.com",
  "password": "password123"
}
```

---

## 📚 Resumo

1. **NestJS é modular**: Cada funcionalidade é um módulo
2. **DI é automático**: Você declara dependências, NestJS injeta
3. **ConfigService é melhor**: Validação, tipagem, fallback
4. **Pipes validam**: Dados são validados antes de chegar no controller
5. **Services contêm lógica**: Controllers são finos, Services são grossos
6. **Guards protegem**: Rotas podem ser protegidas com guards

---

## 🔗 Recursos

- [Documentação Oficial NestJS](https://docs.nestjs.com)
- [Dependency Injection](https://docs.nestjs.com/fundamentals/custom-providers)
- [Configuration](https://docs.nestjs.com/techniques/configuration)
- [Pipes](https://docs.nestjs.com/pipes)
