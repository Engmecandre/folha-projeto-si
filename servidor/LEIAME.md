# Servidor do piloto

Servidor pequeno para os 5 do piloto usarem os mesmos dados. Guarda tudo num arquivo SQLite e
serve as telas do aplicativo. Usa só o Python 3 que já vem no Linux: nada para instalar.

O modelo de dados está explicado em [`docs/MODELO_DE_DADOS.md`](../docs/MODELO_DE_DADOS.md).

## Instalar no servidor Linux

```bash
git clone https://github.com/Engmecandre/folha-projeto-si.git
cd folha-projeto-si
```

## Cadastrar as pessoas

Cada comando pede a senha duas vezes (mínimo 6 caracteres). A senha é guardada com hash, nunca em texto.

```bash
python3 servidor/servidor.py usuario-novo "Nome da Pessoa"
python3 servidor/servidor.py usuario-novo "Nome do Comercial" --perfil Comercial
python3 servidor/servidor.py usuarios                      # lista quem está cadastrado
python3 servidor/servidor.py usuario-senha "Nome da Pessoa"  # troca a senha
python3 servidor/servidor.py usuario-desativar "Nome"        # impede de entrar, mantém o histórico
```

Perfis: `Engenharia` (edita tudo, padrão), `Aprovador` (aprova gates e comenta), `Comercial` (só lê).

## Iniciar

```bash
python3 servidor/servidor.py servir --porta 8080
```

Abra `http://<endereço-do-servidor>:8080` no navegador. O banco fica em `servidor/dados/engenharia.db`
(mude com `--banco /caminho/arquivo.db` ou a variável `SI_BANCO`).

Para iniciar junto com o Linux, um serviço do systemd:

```ini
# /etc/systemd/system/engenharia-si.service
[Unit]
Description=Sistema da Engenharia de Produto (SI)
After=network.target

[Service]
WorkingDirectory=/opt/folha-projeto-si
ExecStart=/usr/bin/python3 servidor/servidor.py servir --porta 8080 --https
Restart=always
User=engenharia

[Install]
WantedBy=multi-user.target
```

## HTTPS (necessário para notificações)

As notificações com o aplicativo fechado (etapa 4) só funcionam em endereço HTTPS. Coloque um
proxy na frente (Caddy ou Nginx) com certificado e use `--https`, que marca o cookie de login como seguro.

Exemplo com Caddy (certificado automático):

```
engenharia.suaempresa.com.br {
    reverse_proxy localhost:8080
}
```

## Cópia de segurança

O banco é um único arquivo. Para copiar com o servidor ligado:

```bash
sqlite3 servidor/dados/engenharia.db ".backup '/caminho/backup-$(date +%F).db'"
```

## Trazer os dados da demonstração

No aplicativo da demonstração (GitHub Pages), clique em **Salvar cópia** no rodapé. Depois, entre no
servidor do piloto e clique em **Abrir cópia** com esse arquivo. Os dados vão para o banco da equipe.
