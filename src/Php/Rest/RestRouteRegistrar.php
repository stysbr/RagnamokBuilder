<?php
declare(strict_types=1);

namespace Ragnamok\Rest;


if (!defined('ABSPATH')) {
    exit;
}
final class RestRouteRegistrar
{
    /** @var list<BaseController> */
    private array $controllers;

    /**
     * @param list<BaseController> $controllers
     */
    public function __construct(array $controllers)
    {
        $this->controllers = $controllers;
    }

    public function register(): void
    {
        add_action('rest_api_init', [$this, 'initRoutes']);
    }

    public function initRoutes(): void
    {
        foreach ($this->controllers as $controller) {
            $controller->registerRoutes();
        }
    }
}
