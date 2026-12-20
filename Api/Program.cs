using System.IO.Compression;
using System.Threading.RateLimiting;
using MakuPazar.Api.Endpoints;
using MakuPazar.Api.Services;
using MakuPazar.Core.DataAccess;
using MakuPazar.Core.Models;
using MakuPazar.Core.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.ResponseCompression;

var builder = WebApplication.CreateBuilder(args);

string? baglantiCumlesi = builder.Configuration["Veritabani:BaglantiCumlesi"]
    ?? builder.Configuration.GetConnectionString("DefaultConnection")
    ?? Environment.GetEnvironmentVariable("MAKUPAZAR_BAGLANTI_CUMLESI");

if (string.IsNullOrWhiteSpace(baglantiCumlesi))
    baglantiCumlesi = YapilandirmaServisi.AyarlariYukle().Veritabani.BaglantiCumlesi;

var authPolitikasi = builder.Configuration.GetSection("Auth").Get<AuthPolitikasi>() ?? new AuthPolitikasi();
var epostaAyarlari = builder.Configuration.GetSection("Eposta").Get<EpostaAyarlari>() ?? new EpostaAyarlari();
var jwtAyarlari = builder.Configuration.GetSection("Jwt").Get<JwtAyarlari>() ?? new JwtAyarlari();
var jwtTokenServisi = new JwtTokenServisi(jwtAyarlari, builder.Environment);
string[] allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:5173"];

builder.Services.AddSingleton(new VeritabaniBaglantisi(baglantiCumlesi));
builder.Services.AddSingleton(authPolitikasi);
builder.Services.AddSingleton(epostaAyarlari);
builder.Services.AddSingleton(jwtAyarlari);
builder.Services.AddSingleton(jwtTokenServisi);
builder.Services.AddSingleton<IGorselDeposu, DogrudanYolGorselDeposu>();
builder.Services.AddSingleton<WebGorselServisi>();

if (!string.IsNullOrWhiteSpace(epostaAyarlari.SmtpHost))
    builder.Services.AddSingleton<IEpostaGonderici, SmtpEpostaGonderici>();
else
    builder.Services.AddSingleton<IEpostaGonderici, GelismeEpostaGonderici>();

builder.Services.AddSingleton<EpostaAlanAdiDogrulayici>();
builder.Services.AddHostedService<OtomatikSiparisOnayServisi>();

builder.Services.AddScoped<KullaniciDeposu>();
builder.Services.AddScoped<KategoriDeposu>();
builder.Services.AddScoped<IlanDeposu>();
builder.Services.AddScoped<TeklifDeposu>();
builder.Services.AddScoped<SiparisVeMesajDeposu>();
builder.Services.AddScoped<RaporVeYonetimDeposu>();
builder.Services.AddScoped<GuvenlikDeposu>();

builder.Services.AddScoped<KullaniciServisi>();
builder.Services.AddScoped<KategoriServisi>();
builder.Services.AddScoped<IlanServisi>();
builder.Services.AddScoped<TeklifVeEslesmeServisi>();
builder.Services.AddScoped<SiparisVeMesajServisi>();
builder.Services.AddScoped<RaporVeYonetimServisi>();

builder.Services.AddProblemDetails();
builder.Services.AddMemoryCache();
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
});
builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);
builder.Services.Configure<GzipCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);

builder.Services.AddAuthentication(options =>
    {
        options.DefaultScheme = "SmartAuth";
        options.DefaultAuthenticateScheme = "SmartAuth";
        options.DefaultChallengeScheme = "SmartAuth";
    })
    .AddPolicyScheme("SmartAuth", "Cookie or Bearer JWT", options =>
    {
        options.ForwardDefaultSelector = ctx =>
            ctx.Request.Headers.Authorization.ToString().StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase)
                ? JwtBearerDefaults.AuthenticationScheme
                : CookieAuthenticationDefaults.AuthenticationScheme;
    })
    .AddCookie(options =>
    {
        options.Cookie.Name = "Ogrencidenn.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromDays(7);
        options.SlidingExpiration = true;
        options.Events = new CookieAuthenticationEvents
        {
            OnRedirectToLogin = ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            },
            OnRedirectToAccessDenied = ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            }
        };
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = jwtTokenServisi.DogrulamaParametreleriOlustur();
    });

builder.Services.AddAuthorization();

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("WebApp", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("api", http =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 120,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    options.AddPolicy("auth", http =>
        RateLimitPartition.GetSlidingWindowLimiter(
            partitionKey: http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                SegmentsPerWindow = 3,
                QueueLimit = 0
            }));
});

var app = builder.Build();

app.UseForwardedHeaders();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var feature = context.Features.Get<IExceptionHandlerFeature>();
        if (feature?.Error is not null)
        {
            var logger = context.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("GlobalException");
            logger.LogError(feature.Error, "İşlenmeyen API hatası: {Path}", context.Request.Path);
        }

        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status500InternalServerError,
            Title = "Sunucu hatası",
            Detail = app.Environment.IsDevelopment()
                ? feature?.Error.Message
                : "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin."
        };
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(problem);
    });
});

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    await next();
});

app.UseResponseCompression();

string wwwrootDir = app.Environment.WebRootPath
    ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
bool spaHazir = File.Exists(Path.Combine(wwwrootDir, "index.html"));
if (spaHazir)
{
    app.UseDefaultFiles();
    app.UseStaticFiles(new StaticFileOptions
    {
        OnPrepareResponse = ctx =>
        {
            string reqPath = ctx.Context.Request.Path.Value ?? string.Empty;
            if (reqPath.StartsWith("/assets/", StringComparison.OrdinalIgnoreCase))
            {
                ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
            }
            else if (reqPath.EndsWith("index.html", StringComparison.OrdinalIgnoreCase))
            {
                ctx.Context.Response.Headers.CacheControl = "no-cache";
            }
        }
    });
}

app.UseCors("WebApp");
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// CSRF Guard: /api/* altındaki çerez tabanlı yazma isteklerinde özel istemci başlığı zorunludur.
// Mobil Bearer JWT istekleri tarayıcı tarafından otomatik gönderilmediğinden CSRF riskine tabi değildir.
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api") &&
        (HttpMethods.IsPost(context.Request.Method) ||
         HttpMethods.IsPut(context.Request.Method) ||
         HttpMethods.IsPatch(context.Request.Method) ||
         HttpMethods.IsDelete(context.Request.Method)))
    {
        bool bearerVar = context.Request.Headers.Authorization.ToString()
            .StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase);

        if (!bearerVar)
        {
            string? istemci = context.Request.Headers.TryGetValue("X-MakuPazar-Client", out var deger)
                ? deger.ToString()
                : null;

            if (!string.Equals(istemci, "web", StringComparison.Ordinal) &&
                !string.Equals(istemci, "mobile", StringComparison.Ordinal))
            {
                context.Response.StatusCode = StatusCodes.Status400BadRequest;
                await context.Response.WriteAsJsonAsync(new ProblemDetails
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Geçersiz istemci isteği",
                    Detail = "Öğrencidenn güvenlik başlığı (X-MakuPazar-Client) eksik veya geçersiz."
                });
                return;
            }
        }
    }

    await next();
});

app.MapGet("/health", async (VeritabaniBaglantisi db, CancellationToken iptal) =>
{
    var (baglandi, _) = await db.BaglantiTestEtAsync(iptal);
    return baglandi
        ? Results.Ok(new { status = "ok" })
        : Results.Json(new { status = "unhealthy" }, statusCode: StatusCodes.Status503ServiceUnavailable);
});

var apiV1 = app.MapGroup("/api/v1").RequireRateLimiting("api");
apiV1.MapAuthEndpoints();
apiV1.MapCatalogEndpoints();
apiV1.MapMarketplaceEndpoints();
app.MapMediaEndpoints(apiV1);

app.Map("/api/{**catchall}", () => Results.NotFound());

if (spaHazir)
{
    app.MapFallbackToFile("index.html");
}

app.Run();
