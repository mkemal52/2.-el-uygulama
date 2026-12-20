using MakuPazar.Api.Contracts;
using MakuPazar.Api.Services;

namespace MakuPazar.Api.Endpoints;

public static class MediaEndpoints
{
    public static void MapMediaEndpoints(this WebApplication app, RouteGroupBuilder apiV1)
    {
        apiV1.MapPost("/media/upload", async (
            IFormFile? dosya,
            WebGorselServisi gorselServisi,
            CancellationToken iptal) =>
        {
            var (basarili, url, hata) = await gorselServisi.YukleAsync(dosya, iptal);
            if (!basarili || string.IsNullOrWhiteSpace(url))
                return Results.Problem(detail: hata ?? "Görsel yüklenemedi.", statusCode: StatusCodes.Status400BadRequest);

            return Results.Created(url, new MedyaYukleResponse(url));
        })
        .RequireAuthorization()
        .DisableAntiforgery();

        app.MapGet("/media/uploads/{fileName}", (
            string fileName,
            WebGorselServisi gorselServisi,
            HttpContext http) =>
        {
            if (!gorselServisi.TryResolveFile(gorselServisi.YuklemeKlasoru, fileName, out string fullPath, out string contentType))
                return Results.NotFound();

            DateTime lastWriteUtc = File.GetLastWriteTimeUtc(fullPath);
            http.Response.Headers.CacheControl = "public, max-age=604800";
            return Results.File(
                fullPath,
                contentType,
                lastModified: new DateTimeOffset(lastWriteUtc, TimeSpan.Zero),
                enableRangeProcessing: true);
        });

        app.MapGet("/media/demo/{fileName}", (
            string fileName,
            WebGorselServisi gorselServisi,
            IWebHostEnvironment env,
            HttpContext http) =>
        {
            if (!env.IsDevelopment() || string.IsNullOrWhiteSpace(gorselServisi.DemoKlasoru))
                return Results.NotFound();

            if (!gorselServisi.TryResolveFile(gorselServisi.DemoKlasoru, fileName, out string fullPath, out string contentType))
                return Results.NotFound();

            DateTime lastWriteUtc = File.GetLastWriteTimeUtc(fullPath);
            http.Response.Headers.CacheControl = "public, max-age=604800";
            return Results.File(
                fullPath,
                contentType,
                lastModified: new DateTimeOffset(lastWriteUtc, TimeSpan.Zero),
                enableRangeProcessing: true);
        });
    }
}
