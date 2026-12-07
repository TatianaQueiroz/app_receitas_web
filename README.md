# Receitas — Irmãos Kehdi (Etapa 1)

App web de **custo de produção com perdas** e **tabela nutricional provisória** de receitas, com cadastro de ingredientes, login multiusuário e histórico/auditoria de alterações.

> ⚠️ Esta é a Etapa 1 (base de dados, cálculo e cadastro). Rótulo/PDF é a Etapa 2. Fotos e leitura de rótulo são a Etapa 3. O modelo de dados já está preparado para as duas, sem necessidade de retrabalho.

## Link de teste

**https://app-receitas-web-six.vercel.app**

Login do administrador inicial:
- **E-mail:** `admin@irmaoskehdi.com.br`
- **Senha provisória:** `TrocarSenha123!`

**Troque essa senha assim que possível.** Hoje a troca de senha ainda não tem uma tela própria (fica para a Etapa 2); por ora, para trocar, peça para eu (ou quem tiver acesso ao banco) atualizar o hash da senha, ou recrie o usuário em "Usuários" com uma senha nova e desative o antigo.

## Como o app está organizado

- **Next.js** (site + lógica) publicado na **Vercel** (hospedagem).
- **Banco de dados PostgreSQL** no **Supabase** (onde ficam os ingredientes, receitas, usuários, histórico e as regras legais).
- Os dois serviços têm **camada gratuita**, usada aqui.

## Convidar uma nova pessoa (usuário)

Só um Administrador pode fazer isso:

1. Entre no app e vá em **Usuários** no menu.
2. Preencha nome, e-mail, perfil (Administrador / Editor / Consulta) e uma senha provisória (peça para a pessoa trocar depois).
3. Marque "Liberar visualização de custos" se quiser que um perfil Consulta veja os custos (por padrão, Consulta não vê).

Não existe cadastro aberto — só quem for convidado por um Administrador consegue entrar.

## Como publicar uma atualização do app

O código-fonte desta versão foi publicado diretamente na Vercel (sem repositório Git). Para qualquer alteração futura de código, a forma recomendada é:

1. Colocar o projeto em um repositório Git (GitHub, por exemplo) — isso facilita muito futuras atualizações e revisões.
2. Conectar esse repositório ao projeto `app-receitas-web` na Vercel (Vercel → Project → Settings → Git).
3. A partir daí, toda alteração enviada ao repositório gera uma nova publicação automaticamente.

Enquanto isso não for feito, qualquer alteração de código precisa ser publicada manualmente (como foi feito nesta primeira versão).

## Backup e restauração dos dados

Os dados (ingredientes, receitas, preços, usuários, histórico) ficam no banco Supabase, não no código.

- **Backup:** no painel do Supabase (supabase.com → seu projeto → Database → Backups), a camada gratuita mantém backups diários por um período limitado. Para um backup manual a qualquer momento, pode-se usar a opção de exportar/backup do próprio painel do Supabase.
- **Restauração:** também pelo painel do Supabase, na mesma área de Backups, escolhendo o ponto no tempo para restaurar.
- **Nunca** apagar ou recriar o projeto Supabase sem backup — isso apagaria todos os dados cadastrados.

## Custos de hospedagem

Nesta Etapa 1, tudo está nas camadas gratuitas:

- **Vercel (Hobby/grátis):** suficiente para o uso atual (ambiente de teste, poucos usuários).
- **Supabase (Free):** banco gratuito com limite de armazenamento e de "pausa" do banco após longos períodos de inatividade (o banco "acorda" sozinho no primeiro acesso, pode levar alguns segundos).

Se o uso crescer (mais usuários simultâneos, mais dados, necessidade do banco nunca pausar), os dois serviços têm planos pagos — não é necessário decidir isso agora.

## Proteção de acesso do link da Vercel

O projeto na Vercel tem uma proteção extra opcional chamada "Vercel Authentication" / "Deployment Protection", que pode pedir login com conta Vercel para abrir o link, mesmo com o login do próprio app já existindo. Se algum convidado para testar relatar que não consegue abrir o link, verifique em **Vercel → Project → Settings → Deployment Protection** e desative ali (essa é uma configuração que só o dono do projeto deve alterar, por isso não mexi nela automaticamente).

## Ambiente de teste vs. produção

Por enquanto existe apenas **um** ambiente (o link acima), usado como ambiente de teste, com dados de exemplo. Quando o uso em produção começar de fato, recomenda-se criar um segundo projeto na Vercel e um segundo banco no Supabase, exclusivos para produção, mantendo este como teste/homologação permanente.
