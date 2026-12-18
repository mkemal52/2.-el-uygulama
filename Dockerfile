# 1. Aşama: React + Vite Web Arayüzünü Derle
FROM node:22-alpine AS web-build
WORKDIR /src/Web
COPY Web/package.json Web/package-lock.json ./
RUN npm ci
COPY Web/ ./
RUN npm run build

# 2. Aşama: .NET 10 API'yi Derle ve Yayınla
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api-build
WORKDIR /src
COPY Core/MakuPazar.Core.csproj Core/
COPY Api/MakuPazar.Api.csproj Api/
RUN dotnet restore Api/MakuPazar.Api.csproj
COPY Models/ Models/
COPY DataAccess/ DataAccess/
COPY Services/ Services/
COPY Core/ Core/
COPY Api/ Api/
RUN dotnet publish Api/MakuPazar.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

# 3. Aşama: İnce Çalışma Zamanı İmajı (Non-root kullanıcı)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

RUN mkdir -p /app/AppData/uploads && chown -R app:app /app

COPY --from=api-build --chown=app:app /app/publish .
COPY --from=web-build --chown=app:app /src/Web/dist ./wwwroot

ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production

EXPOSE 8080
USER app

ENTRYPOINT ["dotnet", "MakuPazar.Api.dll"]
