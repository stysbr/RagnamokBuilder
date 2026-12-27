<?php
declare(strict_types=1);

namespace Ragnamok\Core;


if (!defined('ABSPATH')) {
    exit;
}
use Ragnamok\Abilities\PageAbilities;
use Ragnamok\Abilities\StyleAbilities;
use Ragnamok\Abilities\TemplateAbilities;
use Ragnamok\Admin\AdminMenuRegistrar;
use Ragnamok\Admin\AdminPageRenderer;
use Ragnamok\Admin\GlobalStylesPageRenderer;
use Ragnamok\Admin\SettingsRepository;
use Ragnamok\Admin\SettingsSanitizer;
use Ragnamok\Builder\BuilderBootstrap;
use Ragnamok\Cli\RagnamokCliCommand;
use Ragnamok\Components\ComponentPropertyResolver;
use Ragnamok\Components\ComponentRepository;
use Ragnamok\Domain\ElementTreeNormalizer;
use Ragnamok\Domain\ElementTreeValidator;
use Ragnamok\DynamicData\DynamicDataParser;
use Ragnamok\Elements\CodeSignatureGuard;
use Ragnamok\Elements\ElementCatalogBootstrap;
use Ragnamok\Elements\ElementRegistry;
use Ragnamok\Exporter\PackageExporter;
use Ragnamok\Exporter\PackageImporter;
use Ragnamok\Exporter\StandaloneThemeCompiler;
use Ragnamok\Forms\FormSubmissionHandler;
use Ragnamok\Mcp\McpAuthGuard;
use Ragnamok\Mcp\McpController;
use Ragnamok\Mcp\McpDispatcher;
use Ragnamok\Mcp\McpToolRegistry;
use Ragnamok\Mcp\Tools\PageTools;
use Ragnamok\Mcp\Tools\StyleTools;
use Ragnamok\Mcp\Tools\WorkflowTools;
use Ragnamok\Motion\GsapAssetEnqueuer;
use Ragnamok\Motion\GsapConfigSerializer;
use Ragnamok\Motion\TimelineRepository;
use Ragnamok\Personality\JokeCacheService;
use Ragnamok\Popups\PopupRenderer;
use Ragnamok\Query\QueryLoopEngine;
use Ragnamok\Rendering\ElementTreeRenderer;
use Ragnamok\Rendering\PageRenderer;
use Ragnamok\Rest\AdminToolsController;
use Ragnamok\Rest\BuilderToolsController;
use Ragnamok\Rest\ComponentsController;
use Ragnamok\Rest\ElementsController;
use Ragnamok\Rest\ExportController;
use Ragnamok\Rest\MotionController;
use Ragnamok\Rest\PageContentController;
use Ragnamok\Rest\PageSettingsController;
use Ragnamok\Rest\PageSwitcherController;
use Ragnamok\Rest\PersonalityController;
use Ragnamok\Rest\RestRouteRegistrar;
use Ragnamok\Rest\SettingsController;
use Ragnamok\Rest\StylesController;
use Ragnamok\Rest\SubmissionsController;
use Ragnamok\Seo\SeoHeadRenderer;
use Ragnamok\Storage\DatabaseMigrator;
use Ragnamok\Storage\PageContentRepository;
use Ragnamok\Storage\PageRevisionRepository;
use Ragnamok\Storage\PageSettingsRepository;
use Ragnamok\Storage\SaveCoordinator;
use Ragnamok\Styling\BreakpointRegistry;
use Ragnamok\Styling\ColorPaletteRepository;
use Ragnamok\Styling\CssRuleBuilder;
use Ragnamok\Styling\CssVariableManager;
use Ragnamok\Styling\CustomFontStore;
use Ragnamok\Styling\DerivedCssCacheStore;
use Ragnamok\Styling\FrontendStyleEnqueuer;
use Ragnamok\Styling\GlobalClassRepository;
use Ragnamok\Styling\ResponsiveCssCompiler;
use Ragnamok\Styling\ThemeStyleEngine;
use Ragnamok\Styling\VariableRenamePropagator;
use Ragnamok\Templates\TemplateConditionEvaluator;
use Ragnamok\Templates\TemplatePostType;
use Ragnamok\Templates\TemplateResolver;
use Ragnamok\WooCommerce\WooBootstrap;

final class ThemeKernel
{
    private static ?self $instance = null;

    public function __construct(
        private readonly ServiceContainer $container,
    ) {
    }

    public static function boot(): self
    {
        if (self::$instance !== null) {
            return self::$instance;
        }

        $container = new ServiceContainer();
        $kernel = new self($container);
        $kernel->registerCoreServices();
        $kernel->registerStylingServices();
        $kernel->registerContentAndMcpServices();
        $kernel->registerHooks();

        self::$instance = $kernel;
        return $kernel;
    }

    public function container(): ServiceContainer
    {
        return $this->container;
    }

    private function registerCoreServices(): void
    {
        $c = $this->container;
        $c->set(ThemeSetup::class, static fn(): ThemeSetup => new ThemeSetup());
        $c->set(CapabilityManager::class, static fn(): CapabilityManager => new CapabilityManager());
        $c->set(JokeCacheService::class, static fn(): JokeCacheService => new JokeCacheService());
        $c->set(SystemInfoService::class, static fn(): SystemInfoService => new SystemInfoService());
        $c->set(SettingsSanitizer::class, static fn(): SettingsSanitizer => new SettingsSanitizer());
        $c->set(SettingsRepository::class, static fn(ServiceContainer $s): SettingsRepository => new SettingsRepository($s->get(SettingsSanitizer::class)));
        $c->set(FrontendSettingsHooks::class, static fn(ServiceContainer $s): FrontendSettingsHooks => new FrontendSettingsHooks($s->get(SettingsRepository::class)));
        $c->set(SeoHeadRenderer::class, static fn(ServiceContainer $s): SeoHeadRenderer => new SeoHeadRenderer(
            $s->get(SettingsRepository::class),
            $s->get(PageSettingsRepository::class),
            $s->get(DynamicDataParser::class),
        ));
        $c->set(AdminPageRenderer::class, static fn(ServiceContainer $s): AdminPageRenderer => new AdminPageRenderer(
            $s->get(SettingsRepository::class),
            $s->get(SystemInfoService::class),
            $s->get(AdminToolsController::class),
        ));
        $c->set(GlobalStylesPageRenderer::class, static fn(ServiceContainer $s): GlobalStylesPageRenderer => new GlobalStylesPageRenderer($s->get(StyleAbilities::class)));
        $c->set(AdminMenuRegistrar::class, static fn(ServiceContainer $s): AdminMenuRegistrar => new AdminMenuRegistrar(
            $s->get(AdminPageRenderer::class),
            $s->get(GlobalStylesPageRenderer::class),
        ));
        $c->set(TemplatePostType::class, static fn(): TemplatePostType => new TemplatePostType());
        $c->set(WooBootstrap::class, static fn(ServiceContainer $s): WooBootstrap => new WooBootstrap($s->get(DynamicDataParser::class)));
        $c->set(RagnamokCliCommand::class, static fn(): RagnamokCliCommand => new RagnamokCliCommand());
    }

    private function registerStylingServices(): void
    {
        $c = $this->container;
        $c->set(CssRuleBuilder::class, static fn(): CssRuleBuilder => new CssRuleBuilder());
        $c->set(BreakpointRegistry::class, static fn(): BreakpointRegistry => new BreakpointRegistry());
        $c->set(CssVariableManager::class, static fn(): CssVariableManager => new CssVariableManager());
        $c->set(ColorPaletteRepository::class, static fn(): ColorPaletteRepository => new ColorPaletteRepository());
        $c->set(GlobalClassRepository::class, static fn(): GlobalClassRepository => new GlobalClassRepository());
        $c->set(CustomFontStore::class, static fn(): CustomFontStore => new CustomFontStore());
        $c->set(ThemeStyleEngine::class, static fn(ServiceContainer $s): ThemeStyleEngine => new ThemeStyleEngine($s->get(CssRuleBuilder::class)));
        $c->set(VariableRenamePropagator::class, static fn(ServiceContainer $s): VariableRenamePropagator => new VariableRenamePropagator(
            $s->get(CssVariableManager::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
        ));
        $c->set(ResponsiveCssCompiler::class, static fn(ServiceContainer $s): ResponsiveCssCompiler => new ResponsiveCssCompiler(
            $s->get(CssRuleBuilder::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
        ));
        $c->set(DerivedCssCacheStore::class, static fn(ServiceContainer $s): DerivedCssCacheStore => new DerivedCssCacheStore($s->get(ResponsiveCssCompiler::class)));
        $c->set(FrontendStyleEnqueuer::class, static fn(ServiceContainer $s): FrontendStyleEnqueuer => new FrontendStyleEnqueuer(
            $s->get(SettingsRepository::class),
            $s->get(PageContentRepository::class),
            $s->get(ResponsiveCssCompiler::class),
            $s->get(DerivedCssCacheStore::class),
            $s->get(CustomFontStore::class),
        ));
        $c->set(StyleAbilities::class, static fn(ServiceContainer $s): StyleAbilities => new StyleAbilities(
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
            $s->get(CustomFontStore::class),
            $s->get(ResponsiveCssCompiler::class),
            $s->get(VariableRenamePropagator::class),
        ));
    }

    private function registerContentAndMcpServices(): void
    {
        $c = $this->container;
        $c->set(ElementTreeNormalizer::class, static fn(): ElementTreeNormalizer => new ElementTreeNormalizer());
        $c->set(ElementTreeValidator::class, static fn(): ElementTreeValidator => new ElementTreeValidator());
        $c->set(ElementRegistry::class, static fn(): ElementRegistry => ElementCatalogBootstrap::createDefaultRegistry());
        $c->set(PageContentRepository::class, static fn(): PageContentRepository => new PageContentRepository());
        $c->set(PageRevisionRepository::class, static fn(): PageRevisionRepository => new PageRevisionRepository());
        $c->set(PageSettingsRepository::class, static fn(): PageSettingsRepository => new PageSettingsRepository());
        $c->set(ComponentRepository::class, static fn(): ComponentRepository => new ComponentRepository());
        $c->set(ComponentPropertyResolver::class, static fn(): ComponentPropertyResolver => new ComponentPropertyResolver());
        $c->set(CodeSignatureGuard::class, static fn(): CodeSignatureGuard => new CodeSignatureGuard());
        $c->set(DynamicDataParser::class, static fn(): DynamicDataParser => new DynamicDataParser());
        $c->set(QueryLoopEngine::class, static fn(): QueryLoopEngine => new QueryLoopEngine());
        $c->set(TemplateConditionEvaluator::class, static fn(): TemplateConditionEvaluator => new TemplateConditionEvaluator());
        $c->set(TemplateResolver::class, static fn(ServiceContainer $s): TemplateResolver => new TemplateResolver($s->get(TemplateConditionEvaluator::class)));
        $c->set(SaveCoordinator::class, static fn(ServiceContainer $s): SaveCoordinator => new SaveCoordinator(
            $s->get(PageContentRepository::class),
            $s->get(ElementTreeNormalizer::class),
            $s->get(ElementTreeValidator::class),
            $s->get(ElementRegistry::class),
        ));
        $c->set(ElementTreeRenderer::class, static fn(ServiceContainer $s): ElementTreeRenderer => new ElementTreeRenderer(
            $s->get(ElementRegistry::class),
            $s->get(DynamicDataParser::class),
            $s->get(QueryLoopEngine::class),
        ));
        $c->set(PageRenderer::class, static fn(ServiceContainer $s): PageRenderer => new PageRenderer($s->get(PageContentRepository::class), $s->get(ElementTreeRenderer::class)));
        $c->set(PopupRenderer::class, static fn(ServiceContainer $s): PopupRenderer => new PopupRenderer(
            $s->get(PageRenderer::class),
            $s->get(TemplateResolver::class),
        ));
        $c->set(BuilderBootstrap::class, static fn(ServiceContainer $s): BuilderBootstrap => new BuilderBootstrap(
            $s->get(PageContentRepository::class),
            $s->get(ElementRegistry::class),
            $s->get(StyleAbilities::class),
        ));
        $c->set(PackageExporter::class, static fn(ServiceContainer $s): PackageExporter => new PackageExporter(
            $s->get(PageContentRepository::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
            $s->get(CustomFontStore::class),
            $s->get(ComponentRepository::class),
        ));
        $c->set(StandaloneThemeCompiler::class, static fn(ServiceContainer $s): StandaloneThemeCompiler => new StandaloneThemeCompiler(
            $s->get(PageContentRepository::class),
            $s->get(PageRenderer::class),
            $s->get(ResponsiveCssCompiler::class),
        ));
        $c->set(PageAbilities::class, static fn(ServiceContainer $s): PageAbilities => new PageAbilities(
            $s->get(PageContentRepository::class),
            $s->get(SaveCoordinator::class),
            $s->get(ElementTreeValidator::class),
            $s->get(ElementRegistry::class),
        ));
        $c->set(TemplateAbilities::class, static fn(ServiceContainer $s): TemplateAbilities => new TemplateAbilities($s->get(SaveCoordinator::class)));
        $c->set(TimelineRepository::class, static fn(): TimelineRepository => new TimelineRepository());
        $c->set(GsapConfigSerializer::class, static fn(): GsapConfigSerializer => new GsapConfigSerializer());
        $c->set(GsapAssetEnqueuer::class, static fn(ServiceContainer $s): GsapAssetEnqueuer => new GsapAssetEnqueuer(
            $s->get(TimelineRepository::class),
            $s->get(GsapConfigSerializer::class),
            $s->get(TemplateResolver::class),
        ));
        $c->set(DatabaseMigrator::class, static fn(): DatabaseMigrator => new DatabaseMigrator());
        $c->set(FormSubmissionHandler::class, static fn(): FormSubmissionHandler => new FormSubmissionHandler());
        $c->set(PackageImporter::class, static fn(ServiceContainer $s): PackageImporter => new PackageImporter(
            $s->get(SaveCoordinator::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(ThemeStyleEngine::class),
            $s->get(CustomFontStore::class),
            $s->get(ComponentRepository::class),
        ));
        $c->set(PageTools::class, static fn(ServiceContainer $s): PageTools => new PageTools(
            $s->get(PageAbilities::class),
            $s->get(ElementRegistry::class),
            $s->get(PageRenderer::class),
        ));
        $c->set(StyleTools::class, static fn(ServiceContainer $s): StyleTools => new StyleTools(
            $s->get(StyleAbilities::class),
            $s->get(ColorPaletteRepository::class),
        ));
        $c->set(WorkflowTools::class, static fn(ServiceContainer $s): WorkflowTools => new WorkflowTools(
            $s->get(ComponentRepository::class),
            $s->get(TemplateAbilities::class),
            $s->get(TimelineRepository::class),
            $s->get(PackageExporter::class),
            $s->get(StandaloneThemeCompiler::class),
        ));
        $c->set(McpAuthGuard::class, static fn(ServiceContainer $s): McpAuthGuard => new McpAuthGuard($s->get(SettingsRepository::class)));
        $c->set(McpToolRegistry::class, static fn(ServiceContainer $s): McpToolRegistry => new McpToolRegistry(
            $s->get(PageTools::class),
            $s->get(StyleTools::class),
            $s->get(WorkflowTools::class),
        ));
        $c->set(McpDispatcher::class, static fn(ServiceContainer $s): McpDispatcher => new McpDispatcher($s->get(McpToolRegistry::class)));
        $c->set(McpController::class, static fn(ServiceContainer $s): McpController => new McpController($s->get(McpAuthGuard::class), $s->get(McpDispatcher::class)));
        $c->set(SettingsController::class, static fn(ServiceContainer $s): SettingsController => new SettingsController($s->get(SettingsRepository::class), $s->get(SystemInfoService::class)));
        $c->set(PageContentController::class, static fn(ServiceContainer $s): PageContentController => new PageContentController($s->get(PageContentRepository::class), $s->get(SaveCoordinator::class)));
        $c->set(PageSettingsController::class, static fn(ServiceContainer $s): PageSettingsController => new PageSettingsController($s->get(PageSettingsRepository::class)));
        $c->set(PageSwitcherController::class, static fn(): PageSwitcherController => new PageSwitcherController());
        $c->set(ElementsController::class, static fn(ServiceContainer $s): ElementsController => new ElementsController($s->get(ElementRegistry::class)));
        $c->set(ComponentsController::class, static fn(ServiceContainer $s): ComponentsController => new ComponentsController($s->get(ComponentRepository::class)));
        $c->set(StylesController::class, static fn(ServiceContainer $s): StylesController => new StylesController(
            $s->get(StyleAbilities::class),
            $s->get(BreakpointRegistry::class),
            $s->get(CssVariableManager::class),
            $s->get(ColorPaletteRepository::class),
            $s->get(GlobalClassRepository::class),
        ));
        $c->set(MotionController::class, static fn(ServiceContainer $s): MotionController => new MotionController($s->get(TimelineRepository::class)));
        $c->set(BuilderToolsController::class, static fn(ServiceContainer $s): BuilderToolsController => new BuilderToolsController(
            $s->get(PageContentRepository::class),
            $s->get(PageRevisionRepository::class),
            $s->get(SaveCoordinator::class),
            $s->get(TimelineRepository::class),
            $s->get(GlobalClassRepository::class),
            $s->get(CssVariableManager::class),
        ));
        $c->set(ExportController::class, static fn(ServiceContainer $s): ExportController => new ExportController(
            $s->get(PackageExporter::class),
            $s->get(PackageImporter::class),
            $s->get(StandaloneThemeCompiler::class),
        ));
        $c->set(SubmissionsController::class, static fn(): SubmissionsController => new SubmissionsController());
        $c->set(AdminToolsController::class, static fn(ServiceContainer $s): AdminToolsController => new AdminToolsController(
            $s->get(DerivedCssCacheStore::class),
            $s->get(ComponentRepository::class),
            $s->get(SettingsRepository::class),
            $s->get(McpToolRegistry::class),
        ));
        $c->set(PersonalityController::class, static fn(ServiceContainer $s): PersonalityController => new PersonalityController(
            $s->get(JokeCacheService::class),
            $s->get(SettingsRepository::class),
        ));
        $c->set(RestRouteRegistrar::class, static fn(ServiceContainer $s): RestRouteRegistrar => new RestRouteRegistrar([
            $s->get(SettingsController::class),
            $s->get(PageContentController::class),
            $s->get(PageSettingsController::class),
            $s->get(PageSwitcherController::class),
            $s->get(ElementsController::class),
            $s->get(ComponentsController::class),
            $s->get(StylesController::class),
            $s->get(MotionController::class),
            $s->get(BuilderToolsController::class),
            $s->get(ExportController::class),
            $s->get(SubmissionsController::class),
            $s->get(AdminToolsController::class),
            $s->get(PersonalityController::class),
            $s->get(McpController::class),
        ]));
    }

    private function registerHooks(): void
    {
        $this->container->get(ThemeSetup::class)->register();
        $this->container->get(FrontendSettingsHooks::class)->register();
        $this->container->get(SeoHeadRenderer::class)->register();
        $this->container->get(CapabilityManager::class)->register();
        $this->container->get(AdminMenuRegistrar::class)->register();
        $this->container->get(TemplatePostType::class)->register();
        $this->container->get(WooBootstrap::class)->register();
        $this->container->get(BuilderBootstrap::class)->register();
        $this->container->get(PopupRenderer::class)->register();
        $this->container->get(FrontendStyleEnqueuer::class)->register();
        $this->container->get(GsapAssetEnqueuer::class)->register();
        $this->container->get(DatabaseMigrator::class)->register();
        $this->container->get(FormSubmissionHandler::class)->register();
        $this->container->get(RestRouteRegistrar::class)->register();
        $this->container->get(RagnamokCliCommand::class)->register();
    }
}
