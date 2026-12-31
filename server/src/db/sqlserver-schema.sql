-- Equivalent T-SQL schema if switching MovieRepository from SQLite3 to SQL Server.
IF OBJECT_ID('dbo.movies', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.movies (
    tmdb_id              INT             NOT NULL PRIMARY KEY,
    title                NVARCHAR(500)   NOT NULL,
    original_title       NVARCHAR(500)   NULL,
    overview             NVARCHAR(MAX)   NOT NULL DEFAULT N'',
    poster_path          NVARCHAR(500)   NULL,
    backdrop_path        NVARCHAR(500)   NULL,
    release_date         NVARCHAR(32)    NULL,
    vote_average         FLOAT           NOT NULL DEFAULT 0,
    vote_count           INT             NOT NULL DEFAULT 0,
    genre_ids            NVARCHAR(MAX)   NOT NULL DEFAULT N'[]',
    genres               NVARCHAR(MAX)   NOT NULL DEFAULT N'[]',
    is_collection        BIT             NOT NULL DEFAULT 0,
    is_favorite          BIT             NOT NULL DEFAULT 0,
    collection_added_at  DATETIME2(3)    NULL,
    favorite_added_at    DATETIME2(3)    NULL,
    created_at           DATETIME2(3)    NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at           DATETIME2(3)    NOT NULL DEFAULT SYSUTCDATETIME()
  );

  CREATE INDEX idx_movies_collection
    ON dbo.movies (is_collection, collection_added_at DESC);

  CREATE INDEX idx_movies_favorite
    ON dbo.movies (is_favorite, favorite_added_at DESC);
END;
