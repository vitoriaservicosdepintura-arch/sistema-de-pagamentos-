-- IA Projetos: o armazenamento privado passa a aceitar os vídeos tutoriais (MP4/WebM) até 50 MB.
-- Não apaga nem altera nenhum ficheiro existente; as regras de acesso (cada utilizador só vê a sua pasta) ficam iguais.
update storage.buckets
set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','video/mp4','video/webm'],
    file_size_limit = 52428800
where id = 'ia-projetos';
